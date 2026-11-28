import { Minus, Plus, Trash2, X, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Product } from '../data/catalog.ts';
import { formatINR } from '../lib/billing.ts';

export interface CartItem {
  product: Product;
  size: string;
  quantity: number;
}

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (sku: string, size: string, delta: number) => void;
  onRemove: (sku: string, size: string) => void;
  onProceedToBilling: () => void;
}

export function CartDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemove,
  onProceedToBilling,
}: CartDrawerProps) {
  const subtotal = items.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0
  );
  const estimatedGst = items.reduce(
    (sum, item) =>
      sum + (item.product.price * item.quantity * item.product.gstRate) / 100,
    0
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#1B2A3B]/35 backdrop-blur-[2px]"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-md bg-[#EEF5FB] h-full flex flex-col border-l border-[#CADCEB]"
          >
            <div className="px-6 py-5 border-b border-[#CADCEB] flex items-center justify-between">
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-[#1B2A3B]">
                  Shopping Bag
                </h2>
                <p className="text-xs text-[#4F647A] mt-0.5 tabular-nums">
                  {items.reduce((acc, i) => acc + i.quantity, 0)} piece
                  {items.reduce((acc, i) => acc + i.quantity, 0) === 1 ? '' : 's'} selected
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shopping bag"
                className="w-10 h-10 inline-flex items-center justify-center rounded-md text-[#4F647A] hover:text-[#1B2A3B] hover:bg-[#E1EDF7] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 divide-y divide-[#CADCEB]">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <p className="font-editorial text-2xl text-[#1B2A3B]">
                    Your bag is currently empty
                  </p>
                  <p className="text-sm text-[#4F647A] mt-2 max-w-xs leading-relaxed">
                    Select garments or accessories from the boutique collection to prepare your personalized GST invoice.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-5 py-2.5 text-sm font-medium bg-[#1B2A3B] text-[#F4F9FD] rounded-md hover:bg-[#2A3F57] transition-colors cursor-pointer"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.product.sku}-${item.size}`}
                    className="py-5 first:pt-0 flex gap-4"
                  >
                    <div className="w-20 h-20 rounded-md overflow-hidden bg-[#E1EDF7] shrink-0 border border-[#CADCEB]">
                      <img
                        src={item.product.imageUrl}
                        alt={item.product.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-editorial text-lg font-semibold text-[#1B2A3B] leading-snug truncate">
                          {item.product.name}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onRemove(item.product.sku, item.size)}
                          aria-label={`Remove ${item.product.name}`}
                          className="p-1 text-[#4F647A] hover:text-[#9E3A47] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-[#4F647A] mt-0.5">
                        Size {item.size} · {item.product.colorTone} · GST {item.product.gstRate}%
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <div className="inline-flex items-center border border-[#CADCEB] rounded-md bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.sku, item.size, -1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1B2A3B] hover:bg-[#E1EDF7] transition-colors cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-medium tabular-nums text-[#1B2A3B]">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.product.sku, item.size, 1)}
                            aria-label="Increase quantity"
                            className="w-8 h-8 inline-flex items-center justify-center text-[#1B2A3B] hover:bg-[#E1EDF7] transition-colors cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="text-sm font-medium tabular-nums text-[#1B2A3B]">
                          {formatINR(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="px-6 py-5 bg-white border-t border-[#CADCEB] space-y-3">
                <div className="flex items-center justify-between text-sm text-[#4F647A]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#1B2A3B] font-medium">
                    {formatINR(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#4F647A]">
                  <span>Estimated GST (12%–18%)</span>
                  <span className="tabular-nums">{formatINR(estimatedGst)}</span>
                </div>
                <div className="pt-2 border-t border-[#CADCEB] flex items-center justify-between text-sm font-semibold text-[#1B2A3B]">
                  <span>Estimated Total</span>
                  <span className="tabular-nums text-base">
                    {formatINR(subtotal + estimatedGst)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onProceedToBilling();
                  }}
                  className="w-full mt-2 py-3 px-5 bg-[#1B2A3B] text-[#F4F9FD] text-sm font-medium rounded-md hover:bg-[#2A3F57] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Billing &amp; Invoice</span>
                  <ArrowRight className="w-4 h-4 text-[#BDD6EC]" />
                </button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
