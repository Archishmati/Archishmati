export type TaxType = 'INTRA_STATE' | 'INTER_STATE';
export type PaymentMethod = 'UPI' | 'CARD' | 'NET_BANKING' | 'COD';
export type DeliveryMethod = 'STANDARD' | 'EXPRESS';

export interface BillableLineInput {
  productId: number;
  sku: string;
  productName: string;
  category: string;
  size: string;
  hsnCode: string;
  gstRate: number;
  unitPrice: number;
  quantity: number;
}

export interface ComputedLineItem extends BillableLineInput {
  lineSubtotal: number;
  lineDiscount: number;
  taxableValue: number;
  lineTax: number;
  cgst: number;
  sgst: number;
  igst: number;
  lineTotal: number;
}

export interface BillingSummary {
  items: ComputedLineItem[];
  subtotal: number;
  promoCode: string | null;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  shippingFee: number;
  grandTotal: number;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function resolvePromoDiscount(
  rawCode: string | null | undefined,
  subtotal: number
): { normalizedCode: string | null; percent: number; message: string | null } {
  const code = (rawCode || '').trim().toUpperCase();
  if (!code) {
    return { normalizedCode: null, percent: 0, message: null };
  }
  if (code === 'ELEGANCE10') {
    return {
      normalizedCode: 'ELEGANCE10',
      percent: 10,
      message: '10% Atelier privilege applied',
    };
  }
  if (code === 'ATELIER15') {
    if (subtotal >= 20000) {
      return {
        normalizedCode: 'ATELIER15',
        percent: 15,
        message: '15% Private salon privilege applied',
      };
    }
    return {
      normalizedCode: null,
      percent: 0,
      message: 'ATELIER15 requires a subtotal of ₹20,000 or more',
    };
  }
  return {
    normalizedCode: null,
    percent: 0,
    message: 'Unrecognized privilege code (try ELEGANCE10)',
  };
}

export function computeBilling(
  lines: BillableLineInput[],
  options: {
    taxType: TaxType;
    deliveryMethod: DeliveryMethod;
    promoCode?: string | null;
  }
): BillingSummary {
  const subtotal = roundCurrency(
    lines.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0)
  );

  const promo = resolvePromoDiscount(options.promoCode, subtotal);
  const discountPercent = promo.percent;

  let totalDiscount = 0;
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalIgst = 0;

  const computedItems: ComputedLineItem[] = lines.map((line) => {
    const lineSubtotal = roundCurrency(line.unitPrice * line.quantity);
    const lineDiscount =
      discountPercent > 0
        ? roundCurrency((lineSubtotal * discountPercent) / 100)
        : 0;
    const taxableValue = roundCurrency(lineSubtotal - lineDiscount);
    const lineTax = roundCurrency((taxableValue * line.gstRate) / 100);

    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (options.taxType === 'INTRA_STATE') {
      cgst = roundCurrency(lineTax / 2);
      sgst = roundCurrency(lineTax - cgst);
    } else {
      igst = lineTax;
    }

    const lineTotal = roundCurrency(taxableValue + lineTax);

    totalDiscount = roundCurrency(totalDiscount + lineDiscount);
    totalTaxable = roundCurrency(totalTaxable + taxableValue);
    totalCgst = roundCurrency(totalCgst + cgst);
    totalSgst = roundCurrency(totalSgst + sgst);
    totalIgst = roundCurrency(totalIgst + igst);

    return {
      ...line,
      lineSubtotal,
      lineDiscount,
      taxableValue,
      lineTax,
      cgst,
      sgst,
      igst,
      lineTotal,
    };
  });

  const totalTax = roundCurrency(totalCgst + totalSgst + totalIgst);
  const shippingFee =
    lines.length === 0 ? 0 : options.deliveryMethod === 'EXPRESS' ? 450 : 0;
  const grandTotal = roundCurrency(totalTaxable + totalTax + shippingFee);

  return {
    items: computedItems,
    subtotal,
    promoCode: promo.normalizedCode,
    discountPercent,
    discountAmount: totalDiscount,
    taxableAmount: totalTaxable,
    cgstAmount: totalCgst,
    sgstAmount: totalSgst,
    igstAmount: totalIgst,
    totalTax,
    shippingFee,
    grandTotal,
  };
}

export interface SavedOrderItem {
  id: number;
  productId: number | null;
  sku: string;
  productName: string;
  category: string;
  size: string;
  hsnCode: string;
  gstRate: number;
  quantity: number;
  unitPrice: number;
  lineSubtotal: number;
  lineTax: number;
  lineTotal: number;
}

export interface SavedOrder {
  id: number;
  invoiceNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerState: string;
  customerPostalCode: string;
  customerGstin: string | null;
  taxType: TaxType;
  paymentMethod: PaymentMethod;
  paymentReference: string | null;
  paymentStatus: 'PAID' | 'PAY_ON_DELIVERY';
  promoCode: string | null;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  totalTax: number;
  shippingFee: number;
  grandTotal: number;
  deliveryMethod: DeliveryMethod;
  notes: string | null;
  createdAt: string;
  items: SavedOrderItem[];
}
