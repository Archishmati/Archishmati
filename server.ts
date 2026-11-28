import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { getOrCreateUser } from './src/db/users.ts';
import {
  createPersistedOrder,
  ensureSeededProducts,
  getUserOrderById,
  getUserOrders,
} from './src/db/boutique.ts';
import { BOUTIQUE_CATALOG } from './src/data/catalog.ts';
import {
  DeliveryMethod,
  PaymentMethod,
  TaxType,
} from './src/lib/billing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_PAYMENT_METHODS = new Set<PaymentMethod>([
  'UPI',
  'CARD',
  'NET_BANKING',
  'COD',
]);
const VALID_DELIVERY_METHODS = new Set<DeliveryMethod>(['STANDARD', 'EXPRESS']);
const VALID_TAX_TYPES = new Set<TaxType>(['INTRA_STATE', 'INTER_STATE']);

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/products', async (_req, res) => {
    try {
      const catalog = await ensureSeededProducts();
      res.json({ products: catalog });
    } catch (error) {
      console.error('Falling back to static boutique catalog:', error);
      res.json({ products: BOUTIQUE_CATALOG });
    }
  });

  app.get('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || '';
      const displayName = req.user?.name || null;

      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized session.' });
      }

      const dbUser = await getOrCreateUser(uid, email, displayName);
      const userOrders = await getUserOrders(dbUser.id);
      res.json({ orders: userOrders });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to load orders.';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/orders/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const email = req.user?.email || '';
      const displayName = req.user?.name || null;
      const orderId = Number(req.params.id);

      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized session.' });
      }
      if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({ error: 'Invalid invoice identifier.' });
      }

      const dbUser = await getOrCreateUser(uid, email, displayName);
      const order = await getUserOrderById(dbUser.id, orderId);

      if (!order) {
        return res.status(404).json({ error: 'Invoice not found.' });
      }

      res.json({ order });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Failed to load invoice.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      const authEmail = req.user?.email || '';
      const authName = req.user?.name || null;

      if (!uid) {
        return res.status(401).json({ error: 'Unauthorized session.' });
      }

      const body = req.body as Record<string, unknown>;
      const customerName = cleanString(body.customerName, 120);
      const customerEmail = cleanString(body.customerEmail, 160);
      const customerPhone = cleanString(body.customerPhone, 30);
      const customerAddress = cleanString(body.customerAddress, 240);
      const customerCity = cleanString(body.customerCity, 80);
      const customerState = cleanString(body.customerState, 80);
      const customerPostalCode = cleanString(body.customerPostalCode, 20);
      const customerGstin = cleanString(body.customerGstin, 20).toUpperCase();
      const paymentReference = cleanString(body.paymentReference, 80);
      const promoCode = cleanString(body.promoCode, 40);
      const notes = cleanString(body.notes, 300);

      const taxType = String(body.taxType || 'INTRA_STATE') as TaxType;
      const paymentMethod = String(body.paymentMethod || 'UPI') as PaymentMethod;
      const deliveryMethod = String(
        body.deliveryMethod || 'STANDARD'
      ) as DeliveryMethod;

      if (!customerName || customerName.length < 2) {
        return res.status(400).json({ error: 'Please enter the customer full name.' });
      }
      if (!customerEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        return res.status(400).json({ error: 'Please enter a valid email address.' });
      }
      if (!customerPhone || customerPhone.replace(/\D/g, '').length < 8) {
        return res.status(400).json({ error: 'Please enter a valid phone number.' });
      }
      if (!customerAddress || !customerCity || !customerState || !customerPostalCode) {
        return res
          .status(400)
          .json({ error: 'Please complete the full shipping and billing address.' });
      }
      if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
        return res.status(400).json({ error: 'Invalid payment method selected.' });
      }
      if (!VALID_DELIVERY_METHODS.has(deliveryMethod)) {
        return res.status(400).json({ error: 'Invalid delivery option selected.' });
      }
      if (!VALID_TAX_TYPES.has(taxType)) {
        return res.status(400).json({ error: 'Invalid GST billing type.' });
      }

      const rawItems = Array.isArray(body.items) ? body.items : [];
      if (rawItems.length === 0) {
        return res
          .status(400)
          .json({ error: 'Your shopping bag is empty. Add items before billing.' });
      }

      const items = rawItems.map((entry: unknown) => {
        const obj = (entry || {}) as Record<string, unknown>;
        return {
          sku: cleanString(obj.sku, 40),
          size: cleanString(obj.size, 20),
          quantity: Number(obj.quantity),
        };
      });

      const dbUser = await getOrCreateUser(uid, authEmail || customerEmail, authName || customerName);
      const savedOrder = await createPersistedOrder({
        userId: dbUser.id,
        customerName,
        customerEmail,
        customerPhone,
        customerAddress,
        customerCity,
        customerState,
        customerPostalCode,
        customerGstin: customerGstin || null,
        taxType,
        paymentMethod,
        paymentReference: paymentReference || null,
        deliveryMethod,
        promoCode: promoCode || null,
        notes: notes || null,
        items,
      });

      res.status(201).json({ order: savedOrder });
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unable to save order.';
      const status =
        message.startsWith('Product SKU') || message.startsWith('Invalid quantity')
          ? 400
          : 500;
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ELEGANCE Boutique server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ELEGANCE server:', err);
  process.exit(1);
});
