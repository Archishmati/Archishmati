import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ATELIER_INFO } from '../data/catalog.ts';
import {
  BillingSummary,
  DeliveryMethod,
  PaymentMethod,
  SavedOrder,
  TaxType,
} from './billing.ts';

export interface InvoiceDocumentData {
  invoiceNumber: string;
  invoiceDate: string;
  statusLabel: string;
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
  notes?: string | null;
  summary: {
    subtotal: number;
    promoCode?: string | null;
    discountAmount: number;
    taxableAmount: number;
    cgstAmount: number;
    sgstAmount: number;
    igstAmount: number;
    totalTax: number;
    shippingFee: number;
    grandTotal: number;
  };
  items: Array<{
    sku: string;
    productName: string;
    size: string;
    hsnCode: string;
    gstRate: number;
    quantity: number;
    unitPrice: number;
    lineSubtotal: number;
    lineTax: number;
    lineTotal: number;
  }>;
}

function formatPdfCurrency(amount: number): string {
  return `INR ${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPaymentMethodLabel(method: PaymentMethod): string {
  switch (method) {
    case 'UPI':
      return 'UPI / Instant Pay';
    case 'CARD':
      return 'Credit / Debit Card';
    case 'NET_BANKING':
      return 'Net Banking';
    case 'COD':
      return 'Cash on Delivery';
  }
}

export function buildDocumentFromSavedOrder(order: SavedOrder): InvoiceDocumentData {
  return {
    invoiceNumber: order.invoiceNumber,
    invoiceDate: new Date(order.createdAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    statusLabel:
      order.paymentStatus === 'PAY_ON_DELIVERY'
        ? 'Confirmed — Pay on Delivery'
        : 'Confirmed — Paid',
    customerName: order.customerName,
    customerEmail: order.customerEmail,
    customerPhone: order.customerPhone,
    customerAddress: order.customerAddress,
    customerCity: order.customerCity,
    customerState: order.customerState,
    customerPostalCode: order.customerPostalCode,
    customerGstin: order.customerGstin,
    taxType: order.taxType,
    paymentMethod: order.paymentMethod,
    paymentReference: order.paymentReference,
    deliveryMethod: order.deliveryMethod,
    notes: order.notes,
    summary: {
      subtotal: order.subtotal,
      promoCode: order.promoCode,
      discountAmount: order.discountAmount,
      taxableAmount: order.taxableAmount,
      cgstAmount: order.cgstAmount,
      sgstAmount: order.sgstAmount,
      igstAmount: order.igstAmount,
      totalTax: order.totalTax,
      shippingFee: order.shippingFee,
      grandTotal: order.grandTotal,
    },
    items: order.items.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      size: item.size,
      hsnCode: item.hsnCode,
      gstRate: item.gstRate,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineSubtotal: item.lineSubtotal,
      lineTax: item.lineTax,
      lineTotal: item.lineTotal,
    })),
  };
}

export function buildDocumentFromDraft(params: {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerState: string;
  customerPostalCode: string;
  customerGstin: string;
  taxType: TaxType;
  paymentMethod: PaymentMethod;
  paymentReference: string;
  deliveryMethod: DeliveryMethod;
  notes: string;
  billing: BillingSummary;
}): InvoiceDocumentData {
  return {
    invoiceNumber: 'PROFORMA-DRAFT',
    invoiceDate: new Date().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    statusLabel: 'Proforma Estimate (Unsaved)',
    customerName: params.customerName || 'Valued Client',
    customerEmail: params.customerEmail || '—',
    customerPhone: params.customerPhone || '—',
    customerAddress: params.customerAddress || 'Address pending',
    customerCity: params.customerCity || '',
    customerState: params.customerState || 'Maharashtra',
    customerPostalCode: params.customerPostalCode || '',
    customerGstin: params.customerGstin || null,
    taxType: params.taxType,
    paymentMethod: params.paymentMethod,
    paymentReference: params.paymentReference || null,
    deliveryMethod: params.deliveryMethod,
    notes: params.notes || null,
    summary: {
      subtotal: params.billing.subtotal,
      promoCode: params.billing.promoCode,
      discountAmount: params.billing.discountAmount,
      taxableAmount: params.billing.taxableAmount,
      cgstAmount: params.billing.cgstAmount,
      sgstAmount: params.billing.sgstAmount,
      igstAmount: params.billing.igstAmount,
      totalTax: params.billing.totalTax,
      shippingFee: params.billing.shippingFee,
      grandTotal: params.billing.grandTotal,
    },
    items: params.billing.items.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      size: item.size,
      hsnCode: item.hsnCode,
      gstRate: item.gstRate,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineSubtotal: item.lineSubtotal,
      lineTax: item.lineTax,
      lineTotal: item.lineTotal,
    })),
  };
}

export function downloadInvoicePdf(docData: InvoiceDocumentData): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 42;

  // Soft pastel blue header panel
  doc.setFillColor(238, 245, 251);
  doc.rect(0, 0, pageWidth, 122, 'F');

  // Subtle slate blue accent line
  doc.setDrawColor(74, 123, 167);
  doc.setLineWidth(1.2);
  doc.line(margin, 122, pageWidth - margin, 122);

  // Brand title
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(27, 42, 59);
  doc.text(ATELIER_INFO.brandName, margin, 48);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(79, 100, 122);
  doc.text(ATELIER_INFO.legalName, margin, 64);
  doc.text(ATELIER_INFO.address, margin, 77);
  doc.text(
    `GSTIN: ${ATELIER_INFO.gstin}   |   ${ATELIER_INFO.email}   |   ${ATELIER_INFO.phone}`,
    margin,
    90
  );

  // Right invoice title & meta
  doc.setFont('times', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(55, 96, 134);
  doc.text('TAX INVOICE', pageWidth - margin, 44, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(27, 42, 59);
  doc.text(`Invoice No: ${docData.invoiceNumber}`, pageWidth - margin, 62, {
    align: 'right',
  });
  doc.text(`Date: ${docData.invoiceDate}`, pageWidth - margin, 75, {
    align: 'right',
  });
  doc.setTextColor(79, 100, 122);
  doc.text(`Status: ${docData.statusLabel}`, pageWidth - margin, 88, {
    align: 'right',
  });

  // Customer & Billing details section
  let currentY = 148;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(55, 96, 134);
  doc.text('BILLED TO', margin, currentY);
  doc.text('PAYMENT & LOGISTICS', pageWidth / 2 + 20, currentY);

  currentY += 15;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(27, 42, 59);
  doc.text(docData.customerName, margin, currentY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(58, 77, 98);
  const addressLine = [
    docData.customerCity,
    docData.customerState,
    docData.customerPostalCode,
  ]
    .filter(Boolean)
    .join(', ');

  doc.text(docData.customerAddress, margin, currentY + 14);
  if (addressLine) {
    doc.text(addressLine, margin, currentY + 27);
  }
  doc.text(
    `Email: ${docData.customerEmail}   |   Phone: ${docData.customerPhone}`,
    margin,
    currentY + 40
  );
  if (docData.customerGstin) {
    doc.text(`Customer GSTIN: ${docData.customerGstin}`, margin, currentY + 53);
  }

  const rightX = pageWidth / 2 + 20;
  doc.text(
    `Method: ${formatPaymentMethodLabel(docData.paymentMethod)}`,
    rightX,
    currentY
  );
  if (docData.paymentReference) {
    doc.text(`Reference: ${docData.paymentReference}`, rightX, currentY + 14);
  }
  doc.text(
    `GST Regime: ${
      docData.taxType === 'INTRA_STATE'
        ? 'Intra-State (CGST + SGST)'
        : 'Inter-State (IGST)'
    }`,
    rightX,
    currentY + 27
  );
  doc.text(
    `Delivery: ${
      docData.deliveryMethod === 'EXPRESS'
        ? 'Express Couture Courier'
        : 'Complimentary White-Glove Standard'
    }`,
    rightX,
    currentY + 40
  );

  // Itemized table
  const tableStartY = docData.customerGstin ? currentY + 74 : currentY + 62;

  autoTable(doc, {
    startY: tableStartY,
    margin: { left: margin, right: margin },
    head: [
      [
        'Garment / Accessory',
        'HSN',
        'Size',
        'Qty',
        'Unit Price',
        'GST',
        'Tax',
        'Line Total',
      ],
    ],
    body: docData.items.map((item) => [
      `${item.productName}\nSKU: ${item.sku}`,
      item.hsnCode,
      item.size,
      String(item.quantity),
      formatPdfCurrency(item.unitPrice),
      `${item.gstRate}%`,
      formatPdfCurrency(item.lineTax),
      formatPdfCurrency(item.lineTotal),
    ]),
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 7,
      textColor: [27, 42, 59],
      lineColor: [202, 220, 235],
      lineWidth: 0.5,
    },
    headStyles: {
      fillColor: [220, 234, 247],
      textColor: [27, 42, 59],
      fontStyle: 'bold',
      lineColor: [189, 214, 236],
      lineWidth: 0.6,
    },
    columnStyles: {
      0: { cellWidth: 165 },
      1: { halign: 'center', cellWidth: 42 },
      2: { halign: 'center', cellWidth: 44 },
      3: { halign: 'center', cellWidth: 30 },
      4: { halign: 'right' },
      5: { halign: 'center', cellWidth: 34 },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: {
      fillColor: [246, 250, 254],
    },
  });

  const finalY =
    (doc as jsPDF & { lastAutoTable?: { finalY?: number } }).lastAutoTable
      ?.finalY || tableStartY + 120;

  // Totals box on right
  const summaryStartY = finalY + 22;
  const labelX = pageWidth - margin - 185;
  const valX = pageWidth - margin;

  const rows: Array<[string, string, boolean?]> = [
    ['Subtotal', formatPdfCurrency(docData.summary.subtotal)],
  ];

  if (docData.summary.discountAmount > 0) {
    rows.push([
      `Privilege Discount${
        docData.summary.promoCode ? ` (${docData.summary.promoCode})` : ''
      }`,
      `- ${formatPdfCurrency(docData.summary.discountAmount)}`,
    ]);
  }

  rows.push(['Taxable Value', formatPdfCurrency(docData.summary.taxableAmount)]);

  if (docData.taxType === 'INTRA_STATE') {
    rows.push(['CGST', formatPdfCurrency(docData.summary.cgstAmount)]);
    rows.push(['SGST', formatPdfCurrency(docData.summary.sgstAmount)]);
  } else {
    rows.push(['IGST', formatPdfCurrency(docData.summary.igstAmount)]);
  }

  rows.push([
    'Shipping & Handling',
    docData.summary.shippingFee === 0
      ? 'Complimentary'
      : formatPdfCurrency(docData.summary.shippingFee),
  ]);

  let yCursor = summaryStartY;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  for (const [label, value] of rows) {
    doc.setTextColor(79, 100, 122);
    doc.text(label, labelX, yCursor);
    doc.setTextColor(27, 42, 59);
    doc.text(value, valX, yCursor, { align: 'right' });
    yCursor += 16;
  }

  // Grand total divider and highlight
  doc.setDrawColor(74, 123, 167);
  doc.setLineWidth(0.8);
  doc.line(labelX, yCursor - 4, valX, yCursor - 4);

  yCursor += 14;
  doc.setFont('times', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(27, 42, 59);
  doc.text('Grand Total', labelX, yCursor);
  doc.text(formatPdfCurrency(docData.summary.grandTotal), valX, yCursor, {
    align: 'right',
  });

  // Optional notes on left
  if (docData.notes) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(55, 96, 134);
    doc.text('ATELIER NOTES', margin, summaryStartY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(58, 77, 98);
    const wrapped = doc.splitTextToSize(docData.notes, 240);
    doc.text(wrapped, margin, summaryStartY + 14);
  }

  // Footer declaration
  const footerY = Math.max(yCursor + 54, 730);
  doc.setDrawColor(202, 220, 235);
  doc.setLineWidth(0.5);
  doc.line(margin, footerY, pageWidth - margin, footerY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(79, 100, 122);
  doc.text(
    'Declaration: Certified that the particulars given above are true and correct under Indian GST regulations.',
    margin,
    footerY + 16
  );
  doc.text(
    'For Maison ELEGANCE Couture Pvt. Ltd. — Computer-generated luxury tax invoice; no physical signature required.',
    margin,
    footerY + 29
  );

  const safeFilename = docData.invoiceNumber.replace(/[^A-Za-z0-9-_]/g, '');
  doc.save(`ELEGANCE-Invoice-${safeFilename}.pdf`);
}
