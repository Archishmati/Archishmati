import { useEffect, useState, useCallback } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AuthProvider } from './context/AuthContext.tsx';
import { ATELIER_INFO, BOUTIQUE_CATALOG, Product } from './data/catalog.ts';
import { ActivePage, Header } from './components/Header.tsx';
import { BoutiquePage } from './components/BoutiquePage.tsx';
import { BillingInvoicePage } from './components/BillingInvoicePage.tsx';
import { CartDrawer, CartItem } from './components/CartDrawer.tsx';

function EleganceBoutiqueApp() {
  const [activePage, setActivePage] = useState<ActivePage>('boutique');
  const [products, setProducts] = useState<Product[]>(BOUTIQUE_CATALOG);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [bagOpen, setBagOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data.products) && data.products.length > 0) {
            setProducts(data.products);
          }
        }
      } catch (err) {
        console.error('Failed to fetch boutique collection:', err);
      } finally {
        if (active) setLoadingProducts(false);
      }
    }
    void loadProducts();
    return () => {
      active = false;
    };
  }, []);

  const handleNavigate = useCallback((page: ActivePage) => {
    setActivePage(page);
    setBagOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAddToCart = useCallback((product: Product, size: string) => {
    setCartItems((prev) => {
      const idx = prev.findIndex(
        (item) => item.product.sku === product.sku && item.size === size
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(25, next[idx].quantity + 1),
        };
        return next;
      }
      return [...prev, { product, size, quantity: 1 }];
    });
  }, []);

  const handleUpdateQty = useCallback(
    (sku: string, size: string, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) => {
            if (item.product.sku === sku && item.size === size) {
              const nextQty = item.quantity + delta;
              return nextQty > 0 ? { ...item, quantity: Math.min(25, nextQty) } : null;
            }
            return item;
          })
          .filter((item): item is CartItem => item !== null)
      );
    },
    []
  );

  const handleRemoveItem = useCallback((sku: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.product.sku === sku && item.size === size))
    );
  }, []);

  const handleClearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const totalBagCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-[#EEF5FB] text-[#1B2A3B]">
      <Header
        activePage={activePage}
        onNavigate={handleNavigate}
        cartCount={totalBagCount}
        onOpenBag={() => {
          if (activePage === 'billing') {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          } else {
            setBagOpen(true);
          }
        }}
      />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          {activePage === 'boutique' ? (
            <motion.div
              key="boutique-page"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <BoutiquePage
                products={products}
                loading={loadingProducts}
                onAddToCart={handleAddToCart}
                onGoToBilling={() => handleNavigate('billing')}
                cartCount={totalBagCount}
              />
            </motion.div>
          ) : (
            <motion.div
              key="billing-page"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
            >
              <BillingInvoicePage
                cartItems={cartItems}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveItem}
                onClearCart={handleClearCart}
                onBackToBoutique={() => handleNavigate('boutique')}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="bg-[#E1EDF7]/75 border-t border-[#CADCEB]">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#4F647A]">
          <div>
            <span className="font-editorial text-lg font-semibold tracking-[0.2em] text-[#1B2A3B]">
              ELEGANCE
            </span>
            <p className="mt-1">
              {ATELIER_INFO.legalName} · {ATELIER_INFO.address}
            </p>
          </div>

          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('boutique')}
              className="hover:text-[#1B2A3B] transition-colors cursor-pointer"
            >
              Boutique
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('billing')}
              className="hover:text-[#1B2A3B] transition-colors cursor-pointer"
            >
              Billing &amp; Invoice
            </button>
            <span className="tabular-nums">© {new Date().getFullYear()} ELEGANCE</span>
          </div>
        </div>
      </footer>

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveItem}
        onProceedToBilling={() => handleNavigate('billing')}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <EleganceBoutiqueApp />
    </AuthProvider>
  );
}
