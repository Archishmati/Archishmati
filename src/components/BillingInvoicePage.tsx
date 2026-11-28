import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Loader2,
  Minus,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { ATELIER_INFO } from '../data/catalog.ts';
import {
  BillableLineInput,
  computeBilling,
  DeliveryMethod,
  formatINR,
  PaymentMethod,
  resolvePromoDiscount,
  SavedOrder,
  TaxType,
} from '../lib/billing.ts';
import {
  buildDocumentFromDraft,
  buildDocumentFromSavedOrder,
  downloadInvoicePdf,
  formatPaymentMethodLabel,
} from '../lib/pdfInvoice.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { CartItem } from './CartDrawer.tsx';

interface BillingInvoicePageProps {
  cartItems: CartItem[];
  onUpdateQty: (sku: string, size: string, delta: number) => void;
  onRemoveItem: (sku: string, size: string) => void;
  onClearCart: () => void;
  onBackToBoutique: () => void;
}

const INDIAN_STATES = [
  'Maharashtra',
  'Delhi',
  'Karnataka',
  'Tamil Nadu',
  'Gujarat',
  'Telangana',
  'West Bengal',
  'Rajasthan',
  'Kerala',
  'Uttar Pradesh',
  'Goa',
];

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  label: string;
  hint: string;
}> = [
  { id: 'UPI', label: 'UPI / Instant Pay', hint: 'GPay, PhonePe, BHIM UPI' },
  { id: 'CARD', label: 'Credit / Debit Card', hint: 'Visa, Mastercard, Amex' },
  { id: 'NET_BANKING', label: 'Net Banking', hint: 'HDFC, ICICI, SBI, Axis' },
  { id: 'COD', label: 'Cash on Delivery', hint: 'Pay upon white-glove arrival' },
];

export function BillingInvoicePage({
  cartItems,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onBackToBoutique,
}: BillingInvoicePageProps) {
  const { user, signInWithGoogle, getToken, authError } = useAuth();

  // Customer details state
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('Mumbai');
  const [customerState, setCustomerState] = useState('Maharashtra');
  const [customerPostalCode, setCustomerPostalCode] = useState('400001');
  const [customerGstin, setCustomerGstin] = useState('');
  const [notes, setNotes] = useState('');

  // Billing configuration state
  const [taxType, setTaxType] = useState<TaxType>('INTRA_STATE');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string>('');

  // Persisted orders & active invoice preview state
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<SavedOrder | null>(null);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null);

  // Auto-fill signed-in user name & email when empty
  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.displayName || '');
      setCustomerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  // Automatically align GST regime with customer state (Maharashtra = Intra-State)
  const handleStateChange = (nextState: string) => {
    setCustomerState(nextState);
    setTaxType(nextState === ATELIER_INFO.state ? 'INTRA_STATE' : 'INTER_STATE');
  };

  // Load authenticated user's persisted orders from Cloud SQL
  const fetchOrders = useCallback(async () => {
    if (!user) {
      setSavedOrders([]);
      return;
    }
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const token = await getToken();
      if (!token) {
        setLoadingOrders(false);
        return;
      }
      const res = await fetch('/api/orders', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load saved invoices.');
      }
      setSavedOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err: unknown) {
      setOrdersError(
        err instanceof Error ? err.message : 'Unable to load saved invoices.'
      );
    } finally {
      setLoadingOrders(false);
    }
  }, [user, getToken]);

  useEffect(() => {
    void fetchOrders();
  }, [fetchOrders]);

  // Compute live draft billing summary from cart items
  const billableLines: BillableLineInput[] = useMemo(
    () =>
      cartItems.map((item) => ({
        productId: item.product.id,
        sku: item.product.sku,
        productName: item.product.name,
        category: item.product.category,
        size: item.size,
        hsnCode: item.product.hsnCode,
        gstRate: item.product.gstRate,
        unitPrice: item.product.price,
        quantity: item.quantity,
      })),
    [cartItems]
  );

  const liveBilling = useMemo(
    () =>
      computeBilling(billableLines, {
        taxType,
        deliveryMethod,
        promoCode: appliedPromo,
      }),
    [billableLines, taxType, deliveryMethod, appliedPromo]
  );

  const promoEvaluation = useMemo(
    () => resolvePromoDiscount(appliedPromo, liveBilling.subtotal),
    [appliedPromo, liveBilling.subtotal]
  );

  const activeInvoiceDoc = useMemo(() => {
    if (selectedOrder) {
      return buildDocumentFromSavedOrder(selectedOrder);
    }
    return buildDocumentFromDraft({
      customerName,
      customerEmail,
      customerPhone,
      customerAddress,
      customerCity,
      customerState,
      customerPostalCode,
      customerGstin,
      taxType,
      paymentMethod,
      paymentReference,
      deliveryMethod,
      notes,
      billing: liveBilling,
    });
  }, [
    selectedOrder,
    customerName,
    customerEmail,
    customerPhone,
    customerAddress,
    customerCity,
    customerState,
    customerPostalCode,
    customerGstin,
    taxType,
    paymentMethod,
    paymentReference,
    deliveryMethod,
    notes,
    liveBilling,
  ]);

  const handleApplyPromo = () => {
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setConfirmationMessage(null);

    if (cartItems.length === 0) {
      setFormError('Your shopping bag is empty. Add boutique pieces before generating an invoice.');
      return;
    }

    if (!customerName.trim() || !customerEmail.trim() || !customerPhone.trim()) {
      setFormError('Please provide customer full name, email address, and phone number.');
      return;
    }
    if (
      !customerAddress.trim() ||
      !customerCity.trim() ||
      !customerState.trim() ||
      !customerPostalCode.trim()
    ) {
      setFormError('Please complete the shipping and billing address fields.');
      return;
    }

    setSubmitting(true);
    try {
      let activeUser = user;
      if (!activeUser) {
        activeUser = await signInWithGoogle();
        if (!activeUser) {
          setFormError('Please sign in with Google to confirm and store your official invoice.');
          setSubmitting(false);
          return;
        }
      }

      const token = await activeUser.getIdToken();
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          customerAddress: customerAddress.trim(),
          customerCity: customerCity.trim(),
          customerState: customerState.trim(),
          customerPostalCode: customerPostalCode.trim(),
          customerGstin: customerGstin.trim() || null,
          taxType,
          paymentMethod,
          paymentReference: paymentReference.trim() || null,
          deliveryMethod,
          promoCode: appliedPromo || null,
          notes: notes.trim() || null,
          items: cartItems.map((c) => ({
            sku: c.product.sku,
            size: c.size,
            quantity: c.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not save your order. Please try again.');
      }

      const createdOrder = data.order as SavedOrder;
      setSelectedOrder(createdOrder);
      setSavedOrders((prev) => [createdOrder, ...prev]);
      onClearCart();
      setConfirmationMessage(
        `Invoice ${createdOrder.invoiceNumber} confirmed and saved. Your PDF tax invoice is ready.`
      );
    } catch (err: unknown) {
      setFormError(
        err instanceof Error ? err.message : 'Unable to process your order right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const canDownloadPdf = activeInvoiceDoc.items.length > 0;

  return (
    <div className="bg-[#EEF5FB] min-h-[calc(100vh-4rem)]">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-8 py-10 lg:py-12">
        {/* Top Page Heading Row */}
        <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-8 border-b border-[#CADCEB]">
          <div>
            <button
              type="button"
              onClick={onBackToBoutique}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4F647A] hover:text-[#1B2A3B] transition-colors cursor-pointer mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Boutique Collection</span>
            </button>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#1B2A3B]">
              Billing &amp; Official Tax Invoice
            </h1>
            <p className="text-sm text-[#4F647A] mt-1.5">
              Review your atelier selection, enter customer billing details, calculate GST automatically, and download your invoice PDF.
            </p>
          </div>

          <div className="text-left sm:text-right text-xs text-[#4F647A]">
            <p className="font-medium text-[#1B2A3B]">
              {selectedOrder
                ? `Viewing Saved Invoice · ${selectedOrder.invoiceNumber}`
                : 'Live Draft Billing Workspace'}
            </p>
            <p className="mt-0.5 tabular-nums">
              Atelier GSTIN {ATELIER_INFO.gstin}
            </p>
          </div>
        </div>

        {/* Success Banner */}
        {confirmationMessage && (
          <div className="no-print mt-6 p-4 bg-[#E5F2EC] border border-[#BBD6C8] rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[#2E6B47] shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-[#1B2A3B]">
                  {confirmationMessage}
                </p>
                <p className="text-xs text-[#4F647A] mt-0.5">
                  Stored permanently in your account order archive below.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadInvoicePdf(activeInvoiceDoc)}
              className="px-4 py-2 text-xs font-medium bg-[#1B2A3B] text-[#F4F9FD] rounded-md hover:bg-[#2A3F57] transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#BDD6EC]" />
              <span>Download PDF</span>
            </button>
          </div>
        )}

        {/* Main 2-Column Billing + Live Invoice Preview Workspace */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* LEFT COLUMN: Bag Items + Customer Details + Payment Form */}
          <form
            onSubmit={handleSubmitOrder}
            className="no-print lg:col-span-6 space-y-8"
            noValidate
          >
            {/* 1. Selected Boutique Pieces */}
            <section className="bg-white border border-[#CADCEB] rounded-lg p-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#CADCEB]">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2A3B]">
                  01. Selected Pieces
                </h2>
                <span className="text-xs text-[#4F647A] tabular-nums">
                  {cartItems.reduce((sum, i) => sum + i.quantity, 0)} items in bag
                </span>
              </div>

              {cartItems.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-[#4F647A]">
                    No new pieces are currently in your shopping bag.
                  </p>
                  <button
                    type="button"
                    onClick={onBackToBoutique}
                    className="mt-4 px-4 py-2 text-xs font-medium bg-[#DCEAF7] text-[#1B2A3B] border border-[#BDD6EC] rounded-md hover:bg-[#CFE2F4] transition-colors cursor-pointer"
                  >
                    Add Pieces from Boutique
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-[#CADCEB]">
                  {cartItems.map((item) => (
                    <div
                      key={`${item.product.sku}-${item.size}`}
                      className="py-4 flex items-center gap-4"
                    >
                      <div className="w-16 h-16 rounded-md overflow-hidden bg-[#E1EDF7] border border-[#CADCEB] shrink-0">
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-editorial text-lg font-semibold text-[#1B2A3B] truncate">
                          {item.product.name}
                        </p>
                        <p className="text-xs text-[#4F647A] tabular-nums">
                          Size {item.size} · {formatINR(item.product.price)} · GST{' '}
                          {item.product.gstRate}%
                        </p>
                      </div>
                      <div className="inline-flex items-center border border-[#CADCEB] rounded-md bg-[#F4F8FC]">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(null);
                            onUpdateQty(item.product.sku, item.size, -1);
                          }}
                          aria-label="Decrease quantity"
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1B2A3B] hover:bg-[#E1EDF7] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-medium tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrder(null);
                            onUpdateQty(item.product.sku, item.size, 1);
                          }}
                          aria-label="Increase quantity"
                          className="w-8 h-8 inline-flex items-center justify-center text-[#1B2A3B] hover:bg-[#E1EDF7] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrder(null);
                          onRemoveItem(item.product.sku, item.size);
                        }}
                        aria-label={`Remove ${item.product.name}`}
                        className="p-1.5 text-[#4F647A] hover:text-[#9E3A47] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* 2. Customer Billing & Shipping Details */}
            <section className="bg-white border border-[#CADCEB] rounded-lg p-6 space-y-5">
              <div className="pb-3 border-b border-[#CADCEB]">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2A3B]">
                  02. Customer Details
                </h2>
                <p className="text-xs text-[#4F647A] mt-0.5">
                  Printed directly onto your official GST tax invoice and courier manifest.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cust-name"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="cust-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerName(e.target.value);
                    }}
                    placeholder="e.g. Ananya Deshmukh"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-email"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="cust-email"
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerEmail(e.target.value);
                    }}
                    placeholder="ananya@example.com"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-phone"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Phone Number *
                  </label>
                  <input
                    id="cust-phone"
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerPhone(e.target.value);
                    }}
                    placeholder="+91 98201 44510"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="cust-address"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Billing &amp; Shipping Address *
                  </label>
                  <input
                    id="cust-address"
                    type="text"
                    required
                    value={customerAddress}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerAddress(e.target.value);
                    }}
                    placeholder="Apartment, Residence, Street & Landmark"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-city"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    City *
                  </label>
                  <input
                    id="cust-city"
                    type="text"
                    required
                    value={customerCity}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerCity(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-state"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    State *
                  </label>
                  <select
                    id="cust-state"
                    value={customerState}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      handleStateChange(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none cursor-pointer"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cust-postal"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Postal Code *
                  </label>
                  <input
                    id="cust-postal"
                    type="text"
                    required
                    value={customerPostalCode}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerPostalCode(e.target.value);
                    }}
                    placeholder="400001"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cust-gstin"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Customer GSTIN (Optional)
                  </label>
                  <input
                    id="cust-gstin"
                    type="text"
                    value={customerGstin}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setCustomerGstin(e.target.value.toUpperCase());
                    }}
                    placeholder="27AAAAA0000A1Z5"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="cust-notes"
                    className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                  >
                    Tailoring or Delivery Note (Optional)
                  </label>
                  <input
                    id="cust-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => {
                      setSelectedOrder(null);
                      setNotes(e.target.value);
                    }}
                    placeholder="e.g. Gift wrap in pastel blue silk ribbon"
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                </div>
              </div>
            </section>

            {/* 3. GST Regime, Privilege Code, Delivery & Payment */}
            <section className="bg-white border border-[#CADCEB] rounded-lg p-6 space-y-6">
              <div className="pb-3 border-b border-[#CADCEB]">
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2A3B]">
                  03. Tax, Delivery &amp; Payment
                </h2>
              </div>

              {/* GST Regime Toggle */}
              <div>
                <span className="block text-xs font-medium text-[#1B2A3B] mb-2">
                  GST Tax Jurisdiction
                </span>
                <div className="grid grid-cols-2 gap-2 p-1 bg-[#E1EDF7] rounded-lg">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(null);
                      setTaxType('INTRA_STATE');
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      taxType === 'INTRA_STATE'
                        ? 'bg-white text-[#1B2A3B] shadow-xs'
                        : 'text-[#4F647A] hover:text-[#1B2A3B]'
                    }`}
                  >
                    Intra-State (CGST + SGST)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(null);
                      setTaxType('INTER_STATE');
                    }}
                    className={`py-2 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      taxType === 'INTER_STATE'
                        ? 'bg-white text-[#1B2A3B] shadow-xs'
                        : 'text-[#4F647A] hover:text-[#1B2A3B]'
                    }`}
                  >
                    Inter-State (IGST)
                  </button>
                </div>
              </div>

              {/* Privilege / Promo Code */}
              <div>
                <label
                  htmlFor="promo-code"
                  className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                >
                  Atelier Privilege Code (Try ELEGANCE10 or ATELIER15)
                </label>
                <div className="flex gap-2">
                  <input
                    id="promo-code"
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    placeholder="Enter privilege code"
                    className="flex-1 px-3.5 py-2 text-sm font-mono uppercase bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(null);
                      handleApplyPromo();
                    }}
                    className="px-4 py-2 text-xs font-medium bg-[#DCEAF7] text-[#1B2A3B] border border-[#BDD6EC] rounded-md hover:bg-[#CFE2F4] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Apply Code
                  </button>
                </div>
                {promoEvaluation.message && (
                  <p
                    className={`text-xs mt-1.5 ${
                      promoEvaluation.percent > 0
                        ? 'text-[#2E6B47]'
                        : 'text-[#9E3A47]'
                    }`}
                  >
                    {promoEvaluation.message}
                  </p>
                )}
              </div>

              {/* Delivery Method */}
              <div>
                <span className="block text-xs font-medium text-[#1B2A3B] mb-2">
                  Courier Option
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(null);
                      setDeliveryMethod('STANDARD');
                    }}
                    className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                      deliveryMethod === 'STANDARD'
                        ? 'bg-[#DCEAF7]/85 border-[#4A7BA7]'
                        : 'bg-[#F4F8FC] border-[#CADCEB] hover:border-[#4A7BA7]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#1B2A3B]">
                      <span>White-Glove Standard</span>
                      <span>Complimentary</span>
                    </div>
                    <p className="text-[11px] text-[#4F647A] mt-1">
                      Insured delivery in 3–5 business days
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrder(null);
                      setDeliveryMethod('EXPRESS');
                    }}
                    className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                      deliveryMethod === 'EXPRESS'
                        ? 'bg-[#DCEAF7]/85 border-[#4A7BA7]'
                        : 'bg-[#F4F8FC] border-[#CADCEB] hover:border-[#4A7BA7]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#1B2A3B]">
                      <span>Express Couture Air</span>
                      <span className="tabular-nums">₹450.00</span>
                    </div>
                    <p className="text-[11px] text-[#4F647A] mt-1">
                      Priority dispatch in 24–48 hours
                    </p>
                  </button>
                </div>
              </div>

              {/* Payment Method */}
              <div>
                <span className="block text-xs font-medium text-[#1B2A3B] mb-2">
                  Payment Method
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PAYMENT_OPTIONS.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrder(null);
                        setPaymentMethod(option.id);
                      }}
                      className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                        paymentMethod === option.id
                          ? 'bg-[#DCEAF7]/85 border-[#4A7BA7]'
                          : 'bg-[#F4F8FC] border-[#CADCEB] hover:border-[#4A7BA7]'
                      }`}
                    >
                      <span className="block text-xs font-semibold text-[#1B2A3B]">
                        {option.label}
                      </span>
                      <span className="block text-[11px] text-[#4F647A] mt-0.5">
                        {option.hint}
                      </span>
                    </button>
                  ))}
                </div>

                {paymentMethod !== 'COD' ? (
                  <div className="mt-3">
                    <label
                      htmlFor="payment-ref"
                      className="block text-xs font-medium text-[#1B2A3B] mb-1.5"
                    >
                      {paymentMethod === 'UPI'
                        ? 'UPI ID / VPA'
                        : paymentMethod === 'CARD'
                          ? 'Cardholder Name & Last 4 Digits'
                          : 'Bank Name / Reference'}
                    </label>
                    <input
                      id="payment-ref"
                      type="text"
                      value={paymentReference}
                      onChange={(e) => {
                        setSelectedOrder(null);
                        setPaymentReference(e.target.value);
                      }}
                      placeholder={
                        paymentMethod === 'UPI'
                          ? 'ananya@okhdfcbank'
                          : paymentMethod === 'CARD'
                            ? 'Ananya Deshmukh · •••• 4242'
                            : 'HDFC Private Banking'
                      }
                      className="w-full px-3.5 py-2 text-sm bg-[#F4F8FC] border border-[#CADCEB] rounded-md text-[#1B2A3B] focus:bg-white focus:border-[#4A7BA7] focus:outline-none"
                    />
                  </div>
                ) : (
                  <p className="mt-3 text-xs text-[#4F647A] bg-[#F4F8FC] border border-[#CADCEB] rounded-md p-3">
                    Cash on Delivery selected. Total payable upon doorstep verification:{' '}
                    <span className="font-semibold text-[#1B2A3B] tabular-nums">
                      {formatINR(liveBilling.grandTotal)}
                    </span>
                    .
                  </p>
                )}
              </div>

              {(formError || authError) && (
                <div className="p-3.5 bg-[#FDEEEF] border border-[#E4B4BA] rounded-md text-xs text-[#7E2B37]">
                  {formError || authError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="w-full py-3.5 px-6 bg-[#1B2A3B] text-[#F4F9FD] text-sm font-medium rounded-md hover:bg-[#2A3F57] disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Order &amp; Generating Invoice...</span>
                  </>
                ) : user ? (
                  <span>
                    Confirm Order &amp; Generate Invoice ·{' '}
                    <span className="tabular-nums">{formatINR(liveBilling.grandTotal)}</span>
                  </span>
                ) : (
                  <span>
                    Sign in with Google &amp; Generate Invoice ·{' '}
                    <span className="tabular-nums">{formatINR(liveBilling.grandTotal)}</span>
                  </span>
                )}
              </button>
            </section>
          </form>

          {/* RIGHT COLUMN: Official Tax Invoice Sheet & PDF Actions */}
          <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-22">
            {/* Invoice Action Bar */}
            <div className="no-print flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#4F647A]">
                <FileText className="w-4 h-4 text-[#376086]" aria-hidden="true" />
                <span>
                  {selectedOrder
                    ? `Confirmed Invoice ${selectedOrder.invoiceNumber}`
                    : 'Live Tax Invoice Preview'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {selectedOrder && (
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-3 py-2 text-xs font-medium text-[#4F647A] bg-white border border-[#CADCEB] rounded-md hover:text-[#1B2A3B] hover:border-[#4A7BA7] transition-colors cursor-pointer"
                  >
                    New Draft
                  </button>
                )}
                <button
                  type="button"
                  disabled={!canDownloadPdf}
                  onClick={() => window.print()}
                  className="px-3.5 py-2 text-xs font-medium text-[#1B2A3B] bg-white border border-[#CADCEB] rounded-md hover:border-[#4A7BA7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  disabled={!canDownloadPdf}
                  onClick={() => downloadInvoicePdf(activeInvoiceDoc)}
                  className="px-4 py-2 text-xs font-medium bg-[#4A7BA7] text-white rounded-md hover:bg-[#376086] disabled:opacity-45 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>

            {/* Official Printable Invoice Document */}
            <div className="invoice-print-sheet bg-white border border-[#CADCEB] rounded-lg overflow-hidden">
              {/* Invoice Header */}
              <div className="p-6 sm:p-8 bg-gradient-to-r from-[#EEF5FB] via-[#DCEAF7]/65 to-[#EEF5FB] border-b border-[#CADCEB]">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <p className="font-editorial text-3xl font-semibold tracking-[0.2em] text-[#1B2A3B]">
                      {ATELIER_INFO.brandName}
                    </p>
                    <p className="text-xs font-medium text-[#1B2A3B] mt-1">
                      {ATELIER_INFO.legalName}
                    </p>
                    <p className="text-[11px] text-[#4F647A] mt-0.5 max-w-xs leading-relaxed">
                      {ATELIER_INFO.address}
                    </p>
                    <p className="text-[11px] font-mono text-[#4F647A] mt-1">
                      GSTIN: {ATELIER_INFO.gstin}
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <p className="font-editorial text-xl font-semibold text-[#376086] tracking-wide">
                      TAX INVOICE
                    </p>
                    <p className="text-xs font-mono text-[#1B2A3B] mt-1 tabular-nums">
                      {activeInvoiceDoc.invoiceNumber}
                    </p>
                    <p className="text-xs text-[#4F647A] mt-0.5 tabular-nums">
                      Date: {activeInvoiceDoc.invoiceDate}
                    </p>
                    <p className="text-xs font-medium text-[#2E6B47] mt-1">
                      {activeInvoiceDoc.statusLabel}
                    </p>
                  </div>
                </div>
              </div>

              {/* Client & Payment Meta */}
              <div className="p-6 sm:px-8 grid grid-cols-1 sm:grid-cols-2 gap-6 border-b border-[#CADCEB] text-xs">
                <div>
                  <p className="font-medium text-[#376086] mb-1.5">Billed To</p>
                  <p className="text-sm font-semibold text-[#1B2A3B]">
                    {activeInvoiceDoc.customerName}
                  </p>
                  <p className="text-[#4F647A] mt-0.5">
                    {activeInvoiceDoc.customerAddress}
                  </p>
                  <p className="text-[#4F647A]">
                    {[
                      activeInvoiceDoc.customerCity,
                      activeInvoiceDoc.customerState,
                      activeInvoiceDoc.customerPostalCode,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="text-[#4F647A] mt-1">
                    {activeInvoiceDoc.customerEmail} · {activeInvoiceDoc.customerPhone}
                  </p>
                  {activeInvoiceDoc.customerGstin && (
                    <p className="font-mono text-[#1B2A3B] mt-1">
                      GSTIN: {activeInvoiceDoc.customerGstin}
                    </p>
                  )}
                </div>

                <div className="sm:text-right space-y-1">
                  <p className="font-medium text-[#376086] mb-1.5">
                    Settlement &amp; Dispatch
                  </p>
                  <p className="text-[#1B2A3B]">
                    {formatPaymentMethodLabel(activeInvoiceDoc.paymentMethod)}
                  </p>
                  {activeInvoiceDoc.paymentReference && (
                    <p className="text-[#4F647A] font-mono text-[11px]">
                      Ref: {activeInvoiceDoc.paymentReference}
                    </p>
                  )}
                  <p className="text-[#4F647A]">
                    {activeInvoiceDoc.taxType === 'INTRA_STATE'
                      ? 'Intra-State GST (CGST + SGST)'
                      : 'Inter-State GST (IGST)'}
                  </p>
                  <p className="text-[#4F647A]">
                    {activeInvoiceDoc.deliveryMethod === 'EXPRESS'
                      ? 'Express Couture Air'
                      : 'Complimentary White-Glove Courier'}
                  </p>
                </div>
              </div>

              {/* Itemized Table */}
              <div className="p-6 sm:px-8">
                {activeInvoiceDoc.items.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#4F647A]">
                    Add pieces from the Boutique page or select a saved invoice below to preview line items and GST breakdown.
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#CADCEB] text-[#4F647A]">
                            <th className="py-2.5 pr-3 font-medium">Piece</th>
                            <th className="py-2.5 px-2 font-medium">HSN</th>
                            <th className="py-2.5 px-2 font-medium text-center">Qty</th>
                            <th className="py-2.5 px-2 font-medium text-right">Rate</th>
                            <th className="py-2.5 px-2 font-medium text-right">GST</th>
                            <th className="py-2.5 pl-2 font-medium text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E7F0F8]">
                          {activeInvoiceDoc.items.map((item, idx) => (
                            <tr key={`${item.sku}-${item.size}-${idx}`}>
                              <td className="py-3 pr-3">
                                <p className="font-medium text-[#1B2A3B]">
                                  {item.productName}
                                </p>
                                <p className="text-[11px] text-[#4F647A]">
                                  Size {item.size} · {item.sku}
                                </p>
                              </td>
                              <td className="py-3 px-2 font-mono text-[#4F647A] tabular-nums">
                                {item.hsnCode}
                              </td>
                              <td className="py-3 px-2 text-center font-mono tabular-nums">
                                {item.quantity}
                              </td>
                              <td className="py-3 px-2 text-right font-mono tabular-nums text-[#4F647A]">
                                {formatINR(item.unitPrice)}
                              </td>
                              <td className="py-3 px-2 text-right font-mono tabular-nums text-[#4F647A]">
                                {item.gstRate}%
                              </td>
                              <td className="py-3 pl-2 text-right font-mono font-medium tabular-nums text-[#1B2A3B]">
                                {formatINR(item.lineTotal)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Automatic Billing & GST Totals */}
                    <div className="mt-6 pt-5 border-t border-[#CADCEB] flex justify-end">
                      <div className="w-full sm:w-72 space-y-2 text-xs">
                        <div className="flex justify-between text-[#4F647A]">
                          <span>Subtotal</span>
                          <span className="font-mono tabular-nums text-[#1B2A3B]">
                            {formatINR(activeInvoiceDoc.summary.subtotal)}
                          </span>
                        </div>

                        {activeInvoiceDoc.summary.discountAmount > 0 && (
                          <div className="flex justify-between text-[#2E6B47]">
                            <span>
                              Privilege Discount
                              {activeInvoiceDoc.summary.promoCode
                                ? ` (${activeInvoiceDoc.summary.promoCode})`
                                : ''}
                            </span>
                            <span className="font-mono tabular-nums">
                              - {formatINR(activeInvoiceDoc.summary.discountAmount)}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between text-[#4F647A]">
                          <span>Taxable Value</span>
                          <span className="font-mono tabular-nums text-[#1B2A3B]">
                            {formatINR(activeInvoiceDoc.summary.taxableAmount)}
                          </span>
                        </div>

                        {activeInvoiceDoc.taxType === 'INTRA_STATE' ? (
                          <>
                            <div className="flex justify-between text-[#4F647A]">
                              <span>CGST</span>
                              <span className="font-mono tabular-nums text-[#1B2A3B]">
                                {formatINR(activeInvoiceDoc.summary.cgstAmount)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#4F647A]">
                              <span>SGST</span>
                              <span className="font-mono tabular-nums text-[#1B2A3B]">
                                {formatINR(activeInvoiceDoc.summary.sgstAmount)}
                              </span>
                            </div>
                          </>
                        ) : (
                          <div className="flex justify-between text-[#4F647A]">
                            <span>IGST</span>
                            <span className="font-mono tabular-nums text-[#1B2A3B]">
                              {formatINR(activeInvoiceDoc.summary.igstAmount)}
                            </span>
                          </div>
                        )}

                        <div className="flex justify-between text-[#4F647A]">
                          <span>Shipping &amp; Handling</span>
                          <span className="font-mono tabular-nums text-[#1B2A3B]">
                            {activeInvoiceDoc.summary.shippingFee === 0
                              ? 'Complimentary'
                              : formatINR(activeInvoiceDoc.summary.shippingFee)}
                          </span>
                        </div>

                        <div className="pt-3 mt-2 border-t border-[#4A7BA7]/50 flex items-baseline justify-between">
                          <span className="font-editorial text-lg font-semibold text-[#1B2A3B]">
                            Grand Total
                          </span>
                          <span className="font-mono text-base font-semibold tabular-nums text-[#1B2A3B]">
                            {formatINR(activeInvoiceDoc.summary.grandTotal)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {activeInvoiceDoc.notes && (
                      <div className="mt-5 pt-4 border-t border-[#E7F0F8] text-xs text-[#4F647A]">
                        <span className="font-medium text-[#1B2A3B]">Atelier Note: </span>
                        {activeInvoiceDoc.notes}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Invoice Legal Footer */}
              <div className="px-6 sm:px-8 py-4 bg-[#F4F8FC] border-t border-[#CADCEB] text-[11px] text-[#4F647A] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  Certified true &amp; compliant under Indian GST Act · {ATELIER_INFO.email}
                </span>
                <span className="font-editorial italic text-xs text-[#376086]">
                  Maison ELEGANCE
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* FULL-WIDTH BOTTOM SECTION: Saved Orders & Persistent Invoice Archive */}
        <section className="no-print mt-14 pt-10 border-t border-[#CADCEB]">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-medium tracking-[0.16em] text-[#376086]">
                Persistent Order Ledger
              </p>
              <h2 className="font-editorial text-3xl font-semibold text-[#1B2A3B] mt-1">
                Saved Orders &amp; Invoice Archive
              </h2>
            </div>

            {!user && (
              <button
                type="button"
                onClick={() => {
                  void signInWithGoogle();
                }}
                className="px-4 py-2 text-xs font-medium bg-[#1B2A3B] text-[#F4F9FD] rounded-md hover:bg-[#2A3F57] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in with Google to View Saved Orders
              </button>
            )}
          </div>

          {!user ? (
            <div className="bg-white border border-[#CADCEB] rounded-lg p-8 text-center">
              <p className="font-editorial text-2xl text-[#1B2A3B]">
                Sign in to access your saved ELEGANCE invoices
              </p>
              <p className="text-sm text-[#4F647A] mt-2 max-w-md mx-auto">
                Your confirmed orders and official GST tax invoices are privately stored in your account archive and can be reopened or downloaded as PDF anytime.
              </p>
            </div>
          ) : loadingOrders ? (
            <div className="bg-white border border-[#CADCEB] rounded-lg p-8 flex items-center justify-center gap-2 text-sm text-[#4F647A]">
              <Loader2 className="w-4 h-4 animate-spin text-[#376086]" />
              <span>Loading your saved invoices...</span>
            </div>
          ) : ordersError ? (
            <div className="bg-[#FDEEEF] border border-[#E4B4BA] rounded-lg p-5 text-sm text-[#7E2B37] flex items-center justify-between gap-4">
              <span>{ordersError}</span>
              <button
                type="button"
                onClick={() => {
                  void fetchOrders();
                }}
                className="px-3.5 py-1.5 text-xs font-medium bg-white border border-[#E4B4BA] rounded-md text-[#1B2A3B] cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : savedOrders.length === 0 ? (
            <div className="bg-white border border-[#CADCEB] rounded-lg p-8 text-center">
              <p className="text-sm text-[#4F647A]">
                No confirmed orders yet. Complete the billing form above to save your first official invoice.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-[#CADCEB] rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#F4F8FC] border-b border-[#CADCEB] text-xs text-[#4F647A]">
                      <th className="py-3.5 px-5 font-medium">Invoice No.</th>
                      <th className="py-3.5 px-4 font-medium">Date</th>
                      <th className="py-3.5 px-4 font-medium">Customer</th>
                      <th className="py-3.5 px-4 font-medium">Payment</th>
                      <th className="py-3.5 px-4 font-medium text-right">GST</th>
                      <th className="py-3.5 px-4 font-medium text-right">Grand Total</th>
                      <th className="py-3.5 px-5 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E7F0F8]">
                    {savedOrders.map((order) => {
                      const isSelected = selectedOrder?.id === order.id;
                      return (
                        <tr
                          key={order.id}
                          className={`transition-colors ${
                            isSelected ? 'bg-[#DCEAF7]/65' : 'hover:bg-[#F4F8FC]'
                          }`}
                        >
                          <td className="py-4 px-5 font-mono text-xs font-medium text-[#1B2A3B] whitespace-nowrap">
                            {order.invoiceNumber}
                          </td>
                          <td className="py-4 px-4 text-xs text-[#4F647A] tabular-nums whitespace-nowrap">
                            {new Date(order.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </td>
                          <td className="py-4 px-4">
                            <p className="text-xs font-medium text-[#1B2A3B]">
                              {order.customerName}
                            </p>
                            <p className="text-[11px] text-[#4F647A]">
                              {order.items.reduce((sum, i) => sum + i.quantity, 0)} piece(s) ·{' '}
                              {order.customerCity}
                            </p>
                          </td>
                          <td className="py-4 px-4 text-xs text-[#4F647A] whitespace-nowrap">
                            {formatPaymentMethodLabel(order.paymentMethod)} ·{' '}
                            <span className="text-[#1B2A3B]">
                              {order.paymentStatus === 'PAY_ON_DELIVERY'
                                ? 'COD'
                                : 'Paid'}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right font-mono text-xs tabular-nums text-[#4F647A] whitespace-nowrap">
                            {formatINR(order.totalTax)}
                          </td>
                          <td className="py-4 px-4 text-right font-mono text-xs font-semibold tabular-nums text-[#1B2A3B] whitespace-nowrap">
                            {formatINR(order.grandTotal)}
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedOrder(order);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="px-3 py-1.5 text-xs font-medium text-[#1B2A3B] bg-[#F4F8FC] border border-[#CADCEB] rounded-md hover:border-[#4A7BA7] transition-colors cursor-pointer"
                              >
                                View
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  downloadInvoicePdf(buildDocumentFromSavedOrder(order))
                                }
                                className="px-3 py-1.5 text-xs font-medium text-white bg-[#4A7BA7] rounded-md hover:bg-[#376086] transition-colors inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>PDF</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
