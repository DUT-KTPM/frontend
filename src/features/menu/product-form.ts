import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from './types';

export function isProductCategory(value: unknown) {
  return value === 'DRINK' || value === 'CAKE' || value === 'SNACK';
}

export function isProductStatus(value: unknown) {
  return value === 'AVAILABLE' || value === 'UNAVAILABLE';
}

export function readProductForm(fields: FormData): CreateProductRequest {
  const name = fields.get('name');
  const price = fields.get('sellingPrice');
  const category = fields.get('category');
  if (
    typeof name !== 'string' ||
    [...name].length < 1 ||
    [...name].length > 150
  )
    throw new Error('Tên sản phẩm cần từ 1 đến 150 ký tự Unicode.');
  // Check the text before Number() so exponents, decimals and blanks are rejected.
  if (
    typeof price !== 'string' ||
    !/^[0-9]+$/.test(price) ||
    !Number.isSafeInteger(Number(price)) ||
    Number(price) < 1
  )
    throw new Error(
      'Giá bán phải là số nguyên từ 1 đến 9.007.199.254.740.991 VND.',
    );
  if (!isProductCategory(category))
    throw new Error('Vui lòng chọn danh mục hợp lệ.');

  function nullableText(field: string): string | null {
    if (fields.get(`${field}Absent`) === 'on') return null;
    const value = fields.get(field);
    if (typeof value !== 'string')
      throw new Error('Vui lòng kiểm tra thông tin sản phẩm.');
    return value;
  }
  return {
    name,
    sellingPrice: Number(price),
    category,
    description: nullableText('description'),
    imageUrl: nullableText('imageUrl'),
  };
}

export function productChanges(
  product: Product,
  values: CreateProductRequest,
): UpdateProductRequest {
  const changes: UpdateProductRequest = {};
  if (values.name !== product.name) changes.name = values.name;
  if (values.sellingPrice !== product.sellingPrice)
    changes.sellingPrice = values.sellingPrice;
  if (values.category !== product.category) changes.category = values.category;
  if (
    values.description !== undefined &&
    values.description !== product.description
  )
    changes.description = values.description;
  if (values.imageUrl !== undefined && values.imageUrl !== product.imageUrl)
    changes.imageUrl = values.imageUrl;
  if (!Object.keys(changes).length)
    throw new Error('Hãy cập nhật ít nhất một thông tin trước khi lưu.');
  return changes;
}
