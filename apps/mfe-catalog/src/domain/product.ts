/** Modelo de dominio interno del Catálogo (no se expone completo a otros MFE). */
export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: Category;
  emoji: string;
  rating: number;
  stock: number;
}

export const CATEGORIES = ['Café', 'Tecnología', 'Hogar', 'Libros'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface ProductQuery {
  search?: string;
  category?: Category | 'Todas';
  sort?: 'relevance' | 'price-asc' | 'price-desc';
}
