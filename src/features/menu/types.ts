// Public DTOs from infrastructure/docs/api-doc/openapi/menu.openapi.yaml v1.0.0.
export type ProductCategory = 'DRINK' | 'CAKE' | 'SNACK';
export type ProductStatus = 'AVAILABLE' | 'UNAVAILABLE';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  sellingPrice: number;
  category: ProductCategory;
  imageUrl: string | null;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductRequest {
  name: string;
  sellingPrice: number;
  category: ProductCategory;
  description?: string | null;
  imageUrl?: string | null;
}

export type UpdateProductRequest = Partial<CreateProductRequest>;

export interface ChangeProductStatusRequest {
  status: ProductStatus;
}

export interface ProductFilters {
  search: string;
  category: ProductCategory | '';
  status: ProductStatus | '';
}
