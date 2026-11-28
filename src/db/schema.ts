import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  colorTone: text('color_tone').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  hsnCode: text('hsn_code').notNull(),
  gstRate: integer('gst_rate').notNull().default(12),
  fabric: text('fabric').notNull(),
  description: text('description').notNull(),
  sizes: text('sizes').notNull(),
  imageUrl: text('image_url').notNull(),
  stock: integer('stock').notNull().default(8),
  featured: boolean('featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerEmail: text('customer_email').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerAddress: text('customer_address').notNull(),
  customerCity: text('customer_city').notNull(),
  customerState: text('customer_state').notNull(),
  customerPostalCode: text('customer_postal_code').notNull(),
  customerGstin: text('customer_gstin'),
  taxType: text('tax_type').notNull().default('INTRA_STATE'),
  paymentMethod: text('payment_method').notNull(),
  paymentReference: text('payment_reference'),
  paymentStatus: text('payment_status').notNull().default('PAID'),
  promoCode: text('promo_code'),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
  discountAmount: numeric('discount_amount', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  taxableAmount: numeric('taxable_amount', { precision: 10, scale: 2 }).notNull(),
  cgstAmount: numeric('cgst_amount', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  sgstAmount: numeric('sgst_amount', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  igstAmount: numeric('igst_amount', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  totalTax: numeric('total_tax', { precision: 10, scale: 2 }).notNull(),
  shippingFee: numeric('shipping_fee', { precision: 10, scale: 2 })
    .notNull()
    .default('0.00'),
  grandTotal: numeric('grand_total', { precision: 10, scale: 2 }).notNull(),
  deliveryMethod: text('delivery_method').notNull().default('STANDARD'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id, { onDelete: 'cascade' })
    .notNull(),
  productId: integer('product_id').references(() => products.id),
  sku: text('sku').notNull(),
  productName: text('product_name').notNull(),
  category: text('category').notNull(),
  size: text('size').notNull(),
  hsnCode: text('hsn_code').notNull(),
  gstRate: integer('gst_rate').notNull().default(12),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  lineSubtotal: numeric('line_subtotal', { precision: 10, scale: 2 }).notNull(),
  lineTax: numeric('line_tax', { precision: 10, scale: 2 }).notNull(),
  lineTotal: numeric('line_total', { precision: 10, scale: 2 }).notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
