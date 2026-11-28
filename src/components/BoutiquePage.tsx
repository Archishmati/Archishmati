import { useMemo, useState } from 'react';
import {
  Check,
  Search,
  SlidersHorizontal,
  X,
  ArrowDown,
  ShoppingBag,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  BOUTIQUE_CATEGORIES,
  BOUTIQUE_TONES,
  Product,
} from '../data/catalog.ts';
import { formatINR } from '../lib/billing.ts';

interface BoutiquePageProps {
  products: Product[];
  loading: boolean;
  onAddToCart: (product: Product, size: string) => void;
  onGoToBilling: () => void;
  cartCount: number;
}

function BoutiqueImage({
  src,
  alt,
  tone,
  className = '',
}: {
  src: string;
  alt: string;
  tone: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  const fallbackBg =
    tone === 'Blush Pink'
      ? 'from-[#F6E9EC] to-[#FAF8F5]'
      : tone === 'Lavender'
        ? 'from-[#F0ECF6] to-[#FAF8F5]'
        : tone === 'Sage Green'
          ? 'from-[#ECF2ED] to-[#FAF8F5]'
          : tone === 'Champagne Gold'
            ? 'from-[#EFE6D5] to-[#FAF8F5]'
            : 'from-[#F3EEE8] to-[#FAF8F5]';

  if (failed || !src) {
    return (
      <div
        className={`w-full h-full bg-gradient-to-br ${fallbackBg} flex flex-col items-center justify-center p-6 text-center`}
      >
        <span className="font-editorial text-2xl tracking-[0.22em] text-[#8F6F3D]">
          ELEGANCE
        </span>
        <span className="text-xs text-[#655B55] mt-2">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function BoutiquePage({
  products,
  loading,
  onAddToCart,
  onGoToBilling,
  cartCount,
}: BoutiquePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedTone, setSelectedTone] = useState<string>('All Tones');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>(
    'featured'
  );
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [heroLookIndex, setHeroLookIndex] = useState<number>(0);

  const heroLooks = useMemo(() => {
    const featured = products.filter((p) => p.featured);
    return featured.length >= 3 ? featured.slice(0, 3) : products.slice(0, 3);
  }, [products]);

  const activeHeroLook = heroLooks[heroLookIndex] || products[0];

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((product) => {
      if (selectedCategory !== 'All' && product.category !== selectedCategory) {
        return false;
      }
      if (selectedTone !== 'All Tones' && product.colorTone !== selectedTone) {
        return false;
      }
      if (product.price > maxPrice) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        product.colorTone.toLowerCase().includes(q) ||
        product.fabric.toLowerCase().includes(q) ||
        product.sku.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return list;
  }, [products, searchQuery, selectedCategory, selectedTone, sortBy, maxPrice]);

  const getSizeForProduct = (product: Product): string => {
    return selectedSizes[product.sku] || product.sizes[0] || 'One Size';
  };

  const handleSelectSize = (sku: string, size: string) => {
    setSelectedSizes((prev) => ({ ...prev, [sku]: size }));
  };

  const handleAdd = (product: Product) => {
    const size = getSizeForProduct(product);
    onAddToCart(product, size);
    const key = `${product.sku}-${size}`;
    setAddedFeedback(key);
    window.setTimeout(() => {
      setAddedFeedback((current) => (current === key ? null : current));
    }, 1400);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedTone('All Tones');
    setSortBy('featured');
    setMaxPrice(30000);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedTone !== 'All Tones' ||
    maxPrice < 30000;

  return (
    <div className="bg-[#FAF8F5]">
      {/* Section 1: Storefront Split-Screen Hero */}
      <section className="border-b border-[#E6DED5] bg-gradient-to-br from-[#FAF8F5] via-[#F6E9EC]/45 to-[#F0ECF6]/45">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium tracking-[0.18em] text-[#8F6F3D]">
                  Spring &amp; Summer Atelier Capsule · Mumbai Pavilion
                </p>
                <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[56px] font-semibold leading-[1.06] text-[#261F1D] mt-4 max-w-xl">
                  Soft silhouettes, tailored in silk and cashmere.
                </h1>
                <p className="text-base text-[#655B55] mt-5 leading-relaxed max-w-lg">
                  Six numbered editions rendered in blush pink, warm ivory, dusty lavender, sage organza, and champagne gold—each accompanied by transparent GST billing and instant PDF invoicing.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#boutique-collection"
                    className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#261F1D] text-[#FAF8F5] text-sm font-medium rounded-md hover:bg-[#3A2F2C] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Explore Collection</span>
                    <ArrowDown className="w-4 h-4 text-[#DFC2C8]" aria-hidden="true" />
                  </a>
                  {cartCount > 0 && (
                    <button
                      type="button"
                      onClick={onGoToBilling}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#261F1D] border border-[#DFC2C8] bg-white/80 rounded-md hover:bg-[#F6E9EC]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Go to Billing &amp; Invoice</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Pastel Palette Provenance Row */}
              <div className="mt-10 pt-6 border-t border-[#E6DED5]">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#655B55]">
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#DFC2C8] border border-[#C9A4AC]" aria-hidden="true" />
                    Blush Pink
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#F3EEE8] border border-[#D8CFC5]" aria-hidden="true" />
                    Warm Ivory
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#CFC4DF] border border-[#B7A9CB]" aria-hidden="true" />
                    Dusty Lavender
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#C5D4C8] border border-[#A8BCA9]" aria-hidden="true" />
                    Sage Green
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-[#B08D57] border border-[#8F6F3D]" aria-hidden="true" />
                    Champagne Gold
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Editorial Lookbook Showcase */}
            <div className="lg:col-span-6 flex flex-col">
              {activeHeroLook && (
                <div className="flex-1 flex flex-col bg-white border border-[#E6DED5] rounded-lg overflow-hidden">
                  <div className="relative aspect-[4/3] lg:flex-1 lg:min-h-[360px] bg-[#F3EEE8] overflow-hidden">
                    <BoutiqueImage
                      src={activeHeroLook.imageUrl}
                      alt={activeHeroLook.name}
                      tone={activeHeroLook.colorTone}
                      className="w-full h-full object-cover transition-transform duration-500"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#261F1D]/80 via-[#261F1D]/35 to-transparent p-5 sm:p-6 text-[#FAF8F5] flex items-end justify-between gap-4">
                      <div>
                        <p className="text-xs text-[#EFE6D5]">
                          {activeHeroLook.category} · {activeHeroLook.colorTone}
                        </p>
                        <h2 className="font-editorial text-2xl font-semibold text-white mt-0.5">
                          {activeHeroLook.name}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAdd(activeHeroLook)}
                        className="px-4 py-2 text-xs font-medium bg-[#FAF8F5] text-[#261F1D] rounded-md hover:bg-[#EFE6D5] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Add · <span className="tabular-nums">{formatINR(activeHeroLook.price)}</span>
                      </button>
                    </div>
                  </div>

                  {/* Interactive Lookbook Switcher */}
                  <div className="grid grid-cols-3 divide-x divide-[#E6DED5] border-t border-[#E6DED5] bg-[#FAF8F5]">
                    {heroLooks.map((look, idx) => (
                      <button
                        key={look.sku}
                        type="button"
                        onClick={() => setHeroLookIndex(idx)}
                        className={`px-3 py-3 text-left transition-colors cursor-pointer ${
                          idx === heroLookIndex
                            ? 'bg-white text-[#261F1D]'
                            : 'text-[#655B55] hover:bg-white/60 hover:text-[#261F1D]'
                        }`}
                      >
                        <span className="block text-[11px] font-mono tabular-nums text-[#8F6F3D]">
                          0{idx + 1}. {look.colorTone}
                        </span>
                        <span className="block text-xs font-medium truncate mt-0.5">
                          {look.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Curated Collection with Search & Filters */}
      <section
        id="boutique-collection"
        className="max-w-[1280px] mx-auto px-6 sm:px-8 py-14 lg:py-16"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#E6DED5]">
          <div>
            <p className="text-xs font-medium tracking-[0.16em] text-[#8F6F3D]">
              Boutique Collection
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#261F1D] mt-1.5">
              Curated Atelier Pieces
            </h2>
          </div>

          {/* Search Field */}
          <div className="relative w-full md:w-80">
            <Search
              className="w-4 h-4 text-[#655B55] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search silk, cashmere, SKU..."
              aria-label="Search boutique collection"
              className="w-full pl-10 pr-9 py-2.5 text-sm bg-white border border-[#E6DED5] rounded-md text-[#261F1D] placeholder:text-[#8E837B] focus:border-[#B08D57] focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#655B55] hover:text-[#261F1D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Interactive Filter & Sort Bar */}
        <div className="py-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Category Segmented Buttons */}
          <div
            role="tablist"
            aria-label="Filter by category"
            className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3EEE8] rounded-lg w-fit"
          >
            {BOUTIQUE_CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-[#261F1D] shadow-xs'
                      : 'text-[#655B55] hover:text-[#261F1D]'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {/* Secondary Filter Controls: Pastel Tone, Max Price, Sort */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 text-xs text-[#655B55]">
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <label htmlFor="tone-filter" className="sr-only">
                Pastel Tone
              </label>
              <select
                id="tone-filter"
                value={selectedTone}
                onChange={(e) => setSelectedTone(e.target.value)}
                className="bg-white border border-[#E6DED5] rounded-md px-3 py-2 text-xs font-medium text-[#261F1D] focus:border-[#B08D57] focus:outline-none cursor-pointer"
              >
                {BOUTIQUE_TONES.map((tone) => (
                  <option key={tone} value={tone}>
                    {tone}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-2 bg-white border border-[#E6DED5] rounded-md px-3 py-1.5">
              <label htmlFor="price-ceiling" className="text-xs text-[#655B55] whitespace-nowrap">
                Up to <span className="font-mono tabular-nums text-[#261F1D]">{formatINR(maxPrice)}</span>
              </label>
              <input
                id="price-ceiling"
                type="range"
                min={7000}
                max={30000}
                step={1000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-24 accent-[#B08D57] cursor-pointer"
              />
            </div>

            <label htmlFor="sort-order" className="sr-only">
              Sort products
            </label>
            <select
              id="sort-order"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc')
              }
              className="bg-white border border-[#E6DED5] rounded-md px-3 py-2 text-xs font-medium text-[#261F1D] focus:border-[#B08D57] focus:outline-none cursor-pointer"
            >
              <option value="featured">Sort: Atelier Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-medium text-[#8F6F3D] hover:text-[#261F1D] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Product Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-2">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="bg-white border border-[#E6DED5] rounded-lg overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-[#F3EEE8]" />
                <div className="p-6 space-y-3">
                  <div className="h-3 w-1/2 bg-[#F3EEE8] rounded" />
                  <div className="h-6 w-3/4 bg-[#F3EEE8] rounded" />
                  <div className="h-4 w-1/3 bg-[#F3EEE8] rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E6DED5] rounded-lg p-12 text-center my-4">
            <h3 className="font-editorial text-2xl font-semibold text-[#261F1D]">
              No atelier pieces match your current filters
            </h3>
            <p className="text-sm text-[#655B55] mt-2">
              Try broadening your search keyword, pastel shade, or price range.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 px-5 py-2.5 text-sm font-medium bg-[#261F1D] text-[#FAF8F5] rounded-md hover:bg-[#3A2F2C] transition-colors cursor-pointer"
            >
              Show All Pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 pt-2">
            {filteredProducts.map((product) => {
              const activeSize = getSizeForProduct(product);
              const isJustAdded = addedFeedback === `${product.sku}-${activeSize}`;

              return (
                <article
                  key={product.sku}
                  className="group bg-white border border-[#E6DED5] rounded-lg overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
                >
                  {/* Uniform 4:3 Studio Photograph */}
                  <div className="relative aspect-[4/3] bg-[#F3EEE8] overflow-hidden">
                    <BoutiqueImage
                      src={product.imageUrl}
                      alt={product.name}
                      tone={product.colorTone}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>

                  {/* Identical Field Order Across Every Card */}
                  <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                    <div>
                      <div className="flex items-center gap-2 text-xs text-[#655B55]">
                        <span>{product.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{product.colorTone}</span>
                      </div>

                      <div className="mt-2 flex items-baseline justify-between gap-3">
                        <h3 className="font-editorial text-[22px] font-semibold text-[#261F1D] leading-snug">
                          {product.name}
                        </h3>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-sm">
                        <span className="font-semibold tabular-nums text-[#261F1D]">
                          {formatINR(product.price)}
                        </span>
                        <span className="text-xs text-[#655B55] tabular-nums">
                          HSN {product.hsnCode} · GST {product.gstRate}%
                        </span>
                      </div>

                      <p className="mt-3 text-xs text-[#655B55] leading-relaxed line-clamp-2">
                        {product.fabric}
                      </p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-[#E6DED5]">
                      {/* Size Selector */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-[#655B55]">Size</span>
                        <div className="flex items-center gap-1.5">
                          {product.sizes.map((size) => (
                            <button
                              key={size}
                              type="button"
                              onClick={() => handleSelectSize(product.sku, size)}
                              className={`min-w-8 px-2 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                                activeSize === size
                                  ? 'bg-[#F6E9EC] border-[#B08D57] text-[#261F1D]'
                                  : 'bg-[#FAF8F5] border-[#E6DED5] text-[#655B55] hover:border-[#B08D57]'
                              }`}
                            >
                              {size}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Action Row */}
                      <div className="flex items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className={`flex-1 py-2.5 px-4 text-xs font-medium rounded-md inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                            isJustAdded
                              ? 'bg-[#ECF2ED] text-[#261F1D] border border-[#A8BCA9]'
                              : 'bg-[#261F1D] text-[#FAF8F5] hover:bg-[#3A2F2C]'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#3B6B46]" />
                              <span>Added to Bag</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-[#DFC2C8]" />
                              <span>Add to Bag</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDetailProduct(product)}
                          className="py-2.5 px-3.5 text-xs font-medium text-[#261F1D] bg-[#FAF8F5] border border-[#E6DED5] rounded-md hover:border-[#B08D57] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Quiet Atelier Standards & Craftsmanship */}
      <section className="border-t border-[#E6DED5] bg-[#F3EEE8]/55">
        <div className="max-w-[1280px] mx-auto px-6 sm:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 divide-y md:divide-y-0 md:divide-x divide-[#E6DED5]">
            <div className="pt-4 md:pt-0 md:pr-6">
              <p className="text-xs font-mono text-[#8F6F3D]">01. Craftsmanship</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#261F1D] mt-1.5">
                Natural Heritage Fibers
              </h3>
              <p className="text-sm text-[#655B55] mt-2 leading-relaxed">
                Grade-6A mulberry silk, double-faced Mongolian cashmere, and hand-rolled Como twill cut in small atelier runs.
              </p>
            </div>
            <div className="pt-6 md:pt-0 md:px-6">
              <p className="text-xs font-mono text-[#8F6F3D]">02. Transparent Billing</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#261F1D] mt-1.5">
                Automated GST Tax Invoices
              </h3>
              <p className="text-sm text-[#655B55] mt-2 leading-relaxed">
                HSN-coded line items with live CGST/SGST or IGST calculation, privilege codes, and instant downloadable PDF receipts.
              </p>
            </div>
            <div className="pt-6 md:pt-0 md:pl-6">
              <p className="text-xs font-mono text-[#8F6F3D]">03. White-Glove Care</p>
              <h3 className="font-editorial text-2xl font-semibold text-[#261F1D] mt-1.5">
                Complimentary Atelier Delivery
              </h3>
              <p className="text-sm text-[#655B55] mt-2 leading-relaxed">
                Dispatched in signature ivory garment boxes with complimentary standard courier or next-day express couture shipping.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Product Detail Overlay (stays on Page 1) */}
      <AnimatePresence>
        {detailProduct && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={detailProduct.name}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailProduct(null)}
              className="fixed inset-0 bg-[#261F1D]/45 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-3xl bg-[#FAF8F5] border border-[#E6DED5] rounded-lg overflow-hidden grid grid-cols-1 md:grid-cols-2"
            >
              <div className="aspect-[4/3] md:aspect-auto md:h-full bg-[#F3EEE8]">
                <BoutiqueImage
                  src={detailProduct.imageUrl}
                  alt={detailProduct.name}
                  tone={detailProduct.colorTone}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <p className="text-xs text-[#655B55]">
                      {detailProduct.category} · {detailProduct.colorTone}
                    </p>
                    <button
                      type="button"
                      onClick={() => setDetailProduct(null)}
                      aria-label="Close product details"
                      className="p-1 text-[#655B55] hover:text-[#261F1D] cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h3 className="font-editorial text-3xl font-semibold text-[#261F1D] mt-2">
                    {detailProduct.name}
                  </h3>

                  <p className="text-lg font-semibold tabular-nums text-[#261F1D] mt-2">
                    {formatINR(detailProduct.price)}
                  </p>

                  <p className="text-sm text-[#655B55] mt-4 leading-relaxed">
                    {detailProduct.description}
                  </p>

                  <div className="mt-5 pt-4 border-t border-[#E6DED5] space-y-1.5 text-xs text-[#655B55]">
                    <p>
                      <span className="text-[#261F1D] font-medium">Composition:</span>{' '}
                      {detailProduct.fabric}
                    </p>
                    <p className="tabular-nums">
                      <span className="text-[#261F1D] font-medium">SKU / HSN:</span>{' '}
                      {detailProduct.sku} · HSN {detailProduct.hsnCode} (GST {detailProduct.gstRate}%)
                    </p>
                    <p className="tabular-nums">
                      <span className="text-[#261F1D] font-medium">Availability:</span>{' '}
                      {detailProduct.stock} pieces in Mumbai Pavilion
                    </p>
                  </div>

                  <div className="mt-5">
                    <span className="block text-xs font-medium text-[#261F1D] mb-2">
                      Select Size
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {detailProduct.sizes.map((size) => {
                        const active = getSizeForProduct(detailProduct) === size;
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => handleSelectSize(detailProduct.sku, size)}
                            className={`min-w-10 px-3 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#F6E9EC] border-[#B08D57] text-[#261F1D]'
                                : 'bg-white border-[#E6DED5] text-[#655B55] hover:border-[#B08D57]'
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-[#E6DED5] flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      handleAdd(detailProduct);
                      setDetailProduct(null);
                    }}
                    className="flex-1 py-3 px-5 bg-[#261F1D] text-[#FAF8F5] text-sm font-medium rounded-md hover:bg-[#3A2F2C] transition-colors cursor-pointer"
                  >
                    Add to Bag
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleAdd(detailProduct);
                      setDetailProduct(null);
                      onGoToBilling();
                    }}
                    className="py-3 px-4 bg-[#F6E9EC] text-[#261F1D] border border-[#DFC2C8] text-sm font-medium rounded-md hover:bg-[#EFE6D5] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Buy &amp; Bill
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
