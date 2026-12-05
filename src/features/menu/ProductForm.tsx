import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import type { CreateProductRequest, Product } from './types';
import { readProductForm } from './product-form';
import { categoryLabels } from './presentation';

export function ProductForm({
  product,
  pending,
  error,
  onSave,
  onClose,
}: {
  product: Product | null;
  pending: boolean;
  error: string;
  onSave: (values: CreateProductRequest) => Promise<void>;
  onClose: () => void;
}) {
  const nameInput = useRef<HTMLInputElement>(null);
  const [validation, setValidation] = useState('');
  const [noDescription, setNoDescription] = useState(
    product?.description == null,
  );
  const [noImage, setNoImage] = useState(product?.imageUrl == null);
  useEffect(() => nameInput.current?.focus(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    let values: CreateProductRequest;
    try {
      values = readProductForm(new FormData(event.currentTarget));
    } catch (error) {
      setValidation(
        error instanceof Error ? error.message : 'Thông tin chưa hợp lệ.',
      );
      return;
    }
    setValidation('');
    await onSave(values);
  }

  return (
    <section
      aria-labelledby="product-form-title"
      className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
    >
      <h2 id="product-form-title" className="text-lg font-semibold">
        {product ? 'Sửa sản phẩm' : 'Tạo sản phẩm'}
      </h2>
      <p className="mt-1 text-sm text-stone-600">
        {product
          ? 'Giá mới chỉ áp dụng cho những lần gọi món tiếp theo.'
          : 'Sản phẩm mới sẽ ở trạng thái đang bán.'}
      </p>
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <fieldset
          disabled={pending}
          className="grid min-w-0 gap-4 sm:grid-cols-2"
        >
          <legend className="sr-only">Thông tin sản phẩm</legend>
          <label className="field sm:col-span-2">
            Tên sản phẩm
            <input
              ref={nameInput}
              name="name"
              defaultValue={product?.name ?? ''}
              required
              aria-describedby="product-name-rule"
            />
            <span id="product-name-rule" className="font-normal text-stone-600">
              Từ 1 đến 150 ký tự Unicode.
            </span>
          </label>
          <label className="field">
            Giá bán (VND)
            <input
              name="sellingPrice"
              type="text"
              inputMode="numeric"
              pattern="[0-9]+"
              required
              defaultValue={product?.sellingPrice ?? ''}
              aria-describedby="product-price-rule"
            />
            <span
              id="product-price-rule"
              className="font-normal text-stone-600"
            >
              Số nguyên từ 1 đến 9.007.199.254.740.991 đồng.
            </span>
          </label>
          <label className="field">
            Danh mục
            <select
              name="category"
              defaultValue={product?.category ?? 'DRINK'}
              required
            >
              <option value="DRINK">{categoryLabels.DRINK}</option>
              <option value="CAKE">{categoryLabels.CAKE}</option>
              <option value="SNACK">{categoryLabels.SNACK}</option>
            </select>
          </label>
          <div className="grid gap-2 sm:col-span-2">
            <label className="field">
              Mô tả
              <textarea
                name="description"
                rows={3}
                disabled={noDescription}
                defaultValue={product?.description ?? ''}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 font-normal text-stone-900 disabled:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                name="descriptionAbsent"
                checked={noDescription}
                onChange={(event) => setNoDescription(event.target.checked)}
              />
              Không có mô tả
            </label>
          </div>
          <div className="grid gap-2 sm:col-span-2">
            <label className="field">
              Đường dẫn ảnh
              <input
                name="imageUrl"
                disabled={noImage}
                defaultValue={product?.imageUrl ?? ''}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                name="imageUrlAbsent"
                checked={noImage}
                onChange={(event) => setNoImage(event.target.checked)}
              />
              Không có ảnh
            </label>
          </div>
        </fieldset>
        {(validation || error) && (
          <p role="alert" className="feedback-error">
            {validation || error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="button-primary" disabled={pending}>
            {pending ? 'Đang lưu…' : product ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
          </button>
          <button
            type="button"
            className="button-secondary"
            disabled={pending}
            onClick={onClose}
          >
            Hủy
          </button>
        </div>
      </form>
    </section>
  );
}
