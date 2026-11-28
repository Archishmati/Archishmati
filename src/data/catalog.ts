export interface Product {
  id: number;
  sku: string;
  name: string;
  category: 'Gowns & Dresses' | 'Outerwear & Tailoring' | 'Accessories';
  colorTone: 'Blush Pink' | 'Lavender' | 'Sage Green' | 'Ivory' | 'Champagne Gold';
  price: number;
  hsnCode: string;
  gstRate: number;
  fabric: string;
  description: string;
  sizes: string[];
  imageUrl: string;
  stock: number;
  featured: boolean;
}

export const BOUTIQUE_CATALOG: Product[] = [
  {
    id: 1,
    sku: 'ELG-GWN-001',
    name: 'Éclat Blush Mulberry Silk Gown',
    category: 'Gowns & Dresses',
    colorTone: 'Blush Pink',
    price: 18500,
    hsnCode: '6204',
    gstRate: 12,
    fabric: '100% Grade-6A Mulberry Silk · Champagne Bullion Waistband',
    description:
      'Bias-cut floor-length evening gown draped in luminous blush pink mulberry silk, finished with a hand-embroidered champagne gold botanical belt.',
    sizes: ['XS', 'S', 'M', 'L'],
    imageUrl: '/src/assets/images/elegance_blush_gown_1795871950576.jpg',
    stock: 6,
    featured: true,
  },
  {
    id: 2,
    sku: 'ELG-OUT-002',
    name: 'Sérénité Lavender Cashmere Trench',
    category: 'Outerwear & Tailoring',
    colorTone: 'Lavender',
    price: 24800,
    hsnCode: '6202',
    gstRate: 12,
    fabric: 'Double-Faced Mongolian Cashmere · Mother-of-Pearl Buttons',
    description:
      'Architectural tailored trench hand-finished in dusty pastel lavender cashmere, accented with sculpted lapels, tie waist, and iridescent shell buttons.',
    sizes: ['XS', 'S', 'M', 'L'],
    imageUrl: '/src/assets/images/elegance_lavender_coat_1795871950411.jpg',
    stock: 5,
    featured: true,
  },
  {
    id: 3,
    sku: 'ELG-GWN-003',
    name: 'Jardin Sage Silk Organza Dress',
    category: 'Gowns & Dresses',
    colorTone: 'Sage Green',
    price: 14200,
    hsnCode: '6204',
    gstRate: 12,
    fabric: 'Pure Pleated Silk Organza · Champagne Satin Ribbon',
    description:
      'Airy sage green silk organza midi dress with a finely knife-pleated sweetheart bodice, sheer bishop sleeves, and a champagne silk waist tie.',
    sizes: ['XS', 'S', 'M', 'L'],
    imageUrl: '/src/assets/images/elegance_sage_dress_1795871952827.jpg',
    stock: 9,
    featured: true,
  },
  {
    id: 4,
    sku: 'ELG-OUT-004',
    name: 'Lumière Ivory Raw Silk Blazer',
    category: 'Outerwear & Tailoring',
    colorTone: 'Ivory',
    price: 16400,
    hsnCode: '6204',
    gstRate: 12,
    fabric: 'Structured Raw Tussar Silk · Brushed Champagne Gold Buttons',
    description:
      'Impeccably tailored double-breasted ivory silk blazer featuring luminous satin peak lapels and custom brushed gold hardware for day-to-evening elegance.',
    sizes: ['XS', 'S', 'M', 'L'],
    imageUrl: '/src/assets/images/elegance_ivory_blazer_1795871952664.jpg',
    stock: 7,
    featured: false,
  },
  {
    id: 5,
    sku: 'ELG-ACC-005',
    name: 'Doré Champagne Satin Pearl Clutch',
    category: 'Accessories',
    colorTone: 'Champagne Gold',
    price: 9600,
    hsnCode: '4202',
    gstRate: 18,
    fabric: 'Duchess Silk Satin · Brushed Brass Clasp & Freshwater Pearls',
    description:
      'Structured evening clutch wrapped in champagne gold duchess satin, topped with a faceted sculptural gold clasp and removable freshwater pearl strap.',
    sizes: ['One Size'],
    imageUrl: '/src/assets/images/elegance_champagne_clutch_1795871953372.jpg',
    stock: 10,
    featured: false,
  },
  {
    id: 6,
    sku: 'ELG-ACC-006',
    name: 'Fleur Botanical Silk Scarf & Pearl Set',
    category: 'Accessories',
    colorTone: 'Ivory',
    price: 6800,
    hsnCode: '6214',
    gstRate: 12,
    fabric: 'Hand-Rolled Como Silk Twill · 18k Vermeil Baroque Pearls',
    description:
      'Collector pairing of a hand-rolled blush, ivory, and sage botanical print silk square alongside artisanal freshwater baroque pearl drop earrings.',
    sizes: ['One Size'],
    imageUrl: '/src/assets/images/elegance_pearl_scarf_set_1795871954651.jpg',
    stock: 12,
    featured: false,
  },
];

export const BOUTIQUE_CATEGORIES = [
  'All',
  'Gowns & Dresses',
  'Outerwear & Tailoring',
  'Accessories',
] as const;

export const BOUTIQUE_TONES = [
  'All Tones',
  'Blush Pink',
  'Ivory',
  'Lavender',
  'Sage Green',
  'Champagne Gold',
] as const;

export const ATELIER_INFO = {
  brandName: 'ELEGANCE',
  legalName: 'Maison ELEGANCE Couture Pvt. Ltd.',
  address: '14 Rue de Verneuil Pavilion, Kala Ghoda, Mumbai 400001, Maharashtra',
  gstin: '27AABCE9482K1Z5',
  state: 'Maharashtra',
  email: 'atelier@elegance-maison.in',
  phone: '+91 22 4892 7100',
};
