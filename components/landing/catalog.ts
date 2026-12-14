export const productIds = [
  'saree',
  'tshirt',
  'agarbatti',
  'pickle',
  'bluetooth',
  'turmeric',
  'chilli',
  'jeera',
  'detergent',
  'atta',
] as const;

export type ProductId = (typeof productIds)[number];
export type ArtId = ProductId | 'sweet';

export type StoreProduct = {
  id: ProductId;
  name: string;
  category: string;
  detail: string;
  tint: string;
};

export const storeProducts: StoreProduct[] = [
  { id: 'saree', name: 'Cotton Saree', category: 'Apparel', detail: 'Handloom cotton', tint: '#f6d4df' },
  { id: 'tshirt', name: 'T-Shirt', category: 'Apparel', detail: 'Everyday cotton tee', tint: '#f8d7e4' },
  { id: 'agarbatti', name: 'Agarbatti', category: 'Puja', detail: 'Mild daily incense', tint: '#f6e0c8' },
  { id: 'pickle', name: 'Pickle', category: 'Food', detail: 'Home-style mango, 400g', tint: '#d9efd4' },
  { id: 'bluetooth', name: 'Bluetooth', category: 'Gadgets', detail: 'Wireless headphones', tint: '#d7e6f8' },
  { id: 'turmeric', name: 'Turmeric Powder', category: 'Spices', detail: 'Bright kitchen haldi', tint: '#f8e7b0' },
  { id: 'chilli', name: 'Chilli Powder', category: 'Spices', detail: 'Byadgi chilli, 200g', tint: '#e5f3d4' },
  { id: 'jeera', name: 'Jeera', category: 'Spices', detail: 'Whole cumin', tint: '#e7f0d0' },
  { id: 'detergent', name: 'Detergent Powder', category: 'Home care', detail: 'For everyday laundry', tint: '#d5e7f8' },
  { id: 'atta', name: 'Atta', category: 'Staples', detail: 'Whole wheat, chakki-fresh', tint: '#f3e4c4' },
];

export const bestSellerIds: ProductId[] = ['saree', 'chilli', 'pickle', 'atta'];

export const shopCategories: { id: string; label: string; art: ArtId; productIds: ProductId[] }[] = [
  { id: 'agarbatti', label: 'Sweets and agarbatti', art: 'sweet', productIds: ['agarbatti'] },
  { id: 'staples', label: 'Atta and staples', art: 'atta', productIds: ['atta'] },
  { id: 'spices', label: 'Spices and pickles', art: 'turmeric', productIds: ['turmeric', 'chilli', 'jeera', 'pickle'] },
  { id: 'home', label: 'Soap and home care', art: 'detergent', productIds: ['detergent'] },
  { id: 'puja', label: 'Puja and wellness', art: 'agarbatti', productIds: ['agarbatti'] },
];

export function productById(id: ProductId) {
  return storeProducts.find((item) => item.id === id)!;
}
