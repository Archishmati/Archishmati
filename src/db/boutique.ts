import { asc, desc, eq, and, inArray } from 'drizzle-orm';
import { db } from './index.ts';
import { orderItems, orders, products } from './schema.ts';
import { BOUTIQUE_CATALOG, Product } from '../data/catalog.ts';
import {
  BillableLineInput,
  computeBilling,
  DeliveryMethod,
  PaymentMethod,
  SavedOrder,
  TaxType,
} from '../lib/billing.ts';

function mapProductRow(row: typeof products.$inferSelect): Product {
  let parsedSizes: string[] = ['S', 'M', 'L'];
  try {
    const parsed = JSON.parse(row.sizes);
    if (Array.isArray(parsed)) {
      parsedSizes = parsed.map(String);
    }
  } catch {
    parsedSizes = ['One Size'];
  }

  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category as Product['category'],
    colorTone: row.colorTone as Product['colorTone'],
    price: Number(row.price),
    hsnCode: row.hsnCode,
    gstRate: row.gstRate,
    fabric: row.fabric,
    description: row.description,
    sizes: parsedSizes,
    imageUrl: row.imageUrl,
    stock: row.stock,
    featured: row.featured,
  };
}

export async function ensureSeededProducts(): Promise<Product[]> {
  try {
    const existing = await db
      .select()
      .from(products)
      .orderBy(asc(products.id));

    if (existing.length > 0) {
      return existing.map(mapProductRow);
    }

    await db
      .insert(products)
      .values(
        BOUTIQUE_CATALOG.map((p) => ({
          sku: p.sku,
          name: p.name,
          category: p.category,
          colorTone: p.colorTone,
          price: p.price.toFixed(2),
          hsnCode: p.hsnCode,
          gstRate: p.gstRate,
          fabric: p.fabric,
          description: p.description,
          sizes: JSON.stringify(p.sizes),
          imageUrl: p.imageUrl,
          stock: p.stock,
          featured: p.featured,
        }))
      )
      .onConflictDoNothing({ target: products.sku });

    const seeded = await db.select().from(products).orderBy(asc(products.id));
    return seeded.map(mapProductRow);
  } catch (error) {
    console.error('Database product query failed:', error);
    throw new Error('Unable to load boutique collection right now.', {
      cause: error,
    });
  }
}

export interface CreateOrderPayload {
  userId: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerState: string;
  customerPostalCode: string;
  customerGstin?: string | null;
  taxType: TaxType;
  paymentMethod: PaymentMethod;
  paymentReference?: string | null;
  deliveryMethod: DeliveryMethod;
  promoCode?: string | null;
  notes?: string | null;
  items: Array<{
    sku: string;
    size: string;
    quantity: number;
  }>;
}

function generateInvoiceNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  return `ELG-${year}${month}-${randomSuffix}`;
}

export async function createPersistedOrder(
  payload: CreateOrderPayload
): Promise<SavedOrder> {
  try {
    const dbProducts = await ensureSeededProducts();
    const productBySku = new Map(dbProducts.map((p) => [p.sku, p]));

    const authoritativeLines: BillableLineInput[] = [];
    for (const reqItem of payload.items) {
      const product = productBySku.get(reqItem.sku);
      if (!product) {
        throw new Error(`Product SKU ${reqItem.sku} is no longer available.`);
      }
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isFinite(qty) || qty < 1 || qty > 25) {
        throw new Error(`Invalid quantity for ${product.name}.`);
      }
      const chosenSize = product.sizes.includes(reqItem.size)
        ? reqItem.size
        : product.sizes[0] || 'One Size';

      authoritativeLines.push({
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        category: product.category,
        size: chosenSize,
        hsnCode: product.hsnCode,
        gstRate: product.gstRate,
        unitPrice: product.price,
        quantity: qty,
      });
    }

    if (authoritativeLines.length === 0) {
      throw new Error('At least one boutique item is required to generate an invoice.');
    }

    const billing = computeBilling(authoritativeLines, {
      taxType: payload.taxType,
      deliveryMethod: payload.deliveryMethod,
      promoCode: payload.promoCode,
    });

    const invoiceNumber = generateInvoiceNumber();
    const paymentStatus: 'PAID' | 'PAY_ON_DELIVERY' =
      payload.paymentMethod === 'COD' ? 'PAY_ON_DELIVERY' : 'PAID';

    const insertedOrders = await db
      .insert(orders)
      .values({
        invoiceNumber,
        userId: payload.userId,
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        customerAddress: payload.customerAddress,
        customerCity: payload.customerCity,
        customerState: payload.customerState,
        customerPostalCode: payload.customerPostalCode,
        customerGstin: payload.customerGstin || null,
        taxType: payload.taxType,
        paymentMethod: payload.paymentMethod,
        paymentReference: payload.paymentReference || null,
        paymentStatus,
        promoCode: billing.promoCode,
        subtotal: billing.subtotal.toFixed(2),
        discountAmount: billing.discountAmount.toFixed(2),
        taxableAmount: billing.taxableAmount.toFixed(2),
        cgstAmount: billing.cgstAmount.toFixed(2),
        sgstAmount: billing.sgstAmount.toFixed(2),
        igstAmount: billing.igstAmount.toFixed(2),
        totalTax: billing.totalTax.toFixed(2),
        shippingFee: billing.shippingFee.toFixed(2),
        grandTotal: billing.grandTotal.toFixed(2),
        deliveryMethod: payload.deliveryMethod,
        notes: payload.notes || null,
      })
      .returning();

    const createdOrder = insertedOrders[0];

    const insertedItems = await db
      .insert(orderItems)
      .values(
        billing.items.map((line) => ({
          orderId: createdOrder.id,
          productId: line.productId,
          sku: line.sku,
          productName: line.productName,
          category: line.category,
          size: line.size,
          hsnCode: line.hsnCode,
          gstRate: line.gstRate,
          quantity: line.quantity,
          unitPrice: line.unitPrice.toFixed(2),
          lineSubtotal: line.lineSubtotal.toFixed(2),
          lineTax: line.lineTax.toFixed(2),
          lineTotal: line.lineTotal.toFixed(2),
        }))
      )
      .returning();

    return mapOrderWithItems(createdOrder, insertedItems);
  } catch (error) {
    console.error('Database order creation failed:', error);
    if (error instanceof Error && error.message.startsWith('Product SKU')) {
      throw error;
    }
    if (error instanceof Error && error.message.startsWith('Invalid quantity')) {
      throw error;
    }
    throw new Error('Unable to save your order right now. Please try again.', {
      cause: error,
    });
  }
}

export async function getUserOrders(userId: number): Promise<SavedOrder[]> {
  try {
    const userOrders = await db
      .select()
      .from(orders)
      .where(eq(orders.userId, userId))
      .orderBy(desc(orders.createdAt));

    if (userOrders.length === 0) {
      return [];
    }

    const orderIds = userOrders.map((o) => o.id);
    const allItems = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));
    const itemsByOrder = new Map<number, Array<typeof orderItems.$inferSelect>>();
    for (const item of allItems) {
      const list = itemsByOrder.get(item.orderId) || [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return userOrders.map((o) =>
      mapOrderWithItems(o, itemsByOrder.get(o.id) || [])
    );
  } catch (error) {
    console.error('Database orders query failed:', error);
    throw new Error('Unable to load your order history right now.', {
      cause: error,
    });
  }
}

export async function getUserOrderById(
  userId: number,
  orderId: number
): Promise<SavedOrder | null> {
  try {
    const found = await db
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.userId, userId)));

    if (found.length === 0) {
      return null;
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId));

    return mapOrderWithItems(found[0], items);
  } catch (error) {
    console.error('Database single order query failed:', error);
    throw new Error('Unable to retrieve invoice details right now.', {
      cause: error,
    });
  }
}

function mapOrderWithItems(
  orderRow: typeof orders.$inferSelect,
  itemRows: Array<typeof orderItems.$inferSelect>
): SavedOrder {
  return {
    id: orderRow.id,
    invoiceNumber: orderRow.invoiceNumber,
    customerName: orderRow.customerName,
    customerEmail: orderRow.customerEmail,
    customerPhone: orderRow.customerPhone,
    customerAddress: orderRow.customerAddress,
    customerCity: orderRow.customerCity,
    customerState: orderRow.customerState,
    customerPostalCode: orderRow.customerPostalCode,
    customerGstin: orderRow.customerGstin,
    taxType: orderRow.taxType as TaxType,
    paymentMethod: orderRow.paymentMethod as PaymentMethod,
    paymentReference: orderRow.paymentReference,
    paymentStatus: orderRow.paymentStatus as 'PAID' | 'PAY_ON_DELIVERY',
    promoCode: orderRow.promoCode,
    subtotal: Number(orderRow.subtotal),
    discountAmount: Number(orderRow.discountAmount),
    taxableAmount: Number(orderRow.taxableAmount),
    cgstAmount: Number(orderRow.cgstAmount),
    sgstAmount: Number(orderRow.sgstAmount),
    igstAmount: Number(orderRow.igstAmount),
    totalTax: Number(orderRow.totalTax),
    shippingFee: Number(orderRow.shippingFee),
    grandTotal: Number(orderRow.grandTotal),
    deliveryMethod: orderRow.deliveryMethod as DeliveryMethod,
    notes: orderRow.notes,
    createdAt:
      orderRow.createdAt instanceof Date
        ? orderRow.createdAt.toISOString()
        : String(orderRow.createdAt),
    items: itemRows.map((item) => ({
      id: item.id,
      productId: item.productId,
      sku: item.sku,
      productName: item.productName,
      category: item.category,
      size: item.size,
      hsnCode: item.hsnCode,
      gstRate: item.gstRate,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
      lineSubtotal: Number(item.lineSubtotal),
      lineTax: Number(item.lineTax),
      lineTotal: Number(item.lineTotal),
    })),
  };
}
