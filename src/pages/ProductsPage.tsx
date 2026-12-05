import { useEffect, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { createProduct, listProducts } from '../features/menu/api';
import { ProductForm } from '../features/menu/ProductForm';
import {
  isProductCategory,
  isProductStatus,
} from '../features/menu/product-form';
import {
  categoryLabels,
  formatProductPrice,
  productStatusLabels,
} from '../features/menu/presentation';
import type {
  CreateProductRequest,
  Product,
  ProductFilters,
} from '../features/menu/types';
import { useMenuError } from '../features/menu/useMenuError';
import { useAuth } from '../hooks/useAuth';
import type { PaginatedResponse } from '../types/api';

const emptyFilters: ProductFilters = { search: '', category: '', status: '' };

export function ProductsPage() {
  const { user, accessToken } = useAuth();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  return (
    <ProductDirectory
      key={user.id}
      token={accessToken}
      canManage={user.role === 'MANAGER'}
    />
  );
}

function ProductDirectory({
  token,
  canManage,
}: {
  token: string;
  canManage: boolean;
}) {
  const handleError = useMenuError();
  const [query, setQuery] = useState('');
  const [request, setRequest] = useState({ filters: emptyFilters, page: 1 });
  const [result, setResult] = useState<{
    request: typeof request;
    data?: PaginatedResponse<Product>;
    error?: string;
  }>();
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const createButton = useRef<HTMLButtonElement>(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void listProducts(
      token,
      request.filters,
      request.page,
      controller.signal,
    ).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ request, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ request, error: handleError(error) });
      },
    );
    return () => controller.abort();
  }, [token, request, handleError]);

  const current = result?.request === request ? result : undefined;
  const list = current?.data;
  const pageCount = Math.min(
    2147483647,
    Math.max(1, Math.ceil((list?.meta.total ?? 0) / (list?.meta.limit ?? 20))),
  );

  function closeForm() {
    setCreating(false);
    window.requestAnimationFrame(() => createButton.current?.focus());
  }

  async function save(values: CreateProductRequest) {
    if (!canManage || saving.current) return;
    saving.current = true;
    setPending(true);
    setActionError('');
    try {
      await createProduct(token, values);
      closeForm();
      setSuccess('Đã tạo sản phẩm.');
      setQuery('');
      setRequest({ filters: emptyFilters, page: 1 });
    } catch (error) {
      setActionError(handleError(error));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  return (
    <section className="grid w-full min-w-0 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            Thực đơn
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Tra cứu sản phẩm, giá bán và trạng thái kinh doanh.
          </p>
        </div>
        {canManage && (
          <button
            ref={createButton}
            type="button"
            className="button-primary"
            hidden={creating}
            onClick={() => {
              setCreating(true);
              setActionError('');
              setSuccess('');
            }}
          >
            + Tạo sản phẩm
          </button>
        )}
      </div>
      {creating && canManage && (
        <ProductForm
          product={null}
          pending={pending}
          error={actionError}
          onSave={save}
          onClose={closeForm}
        />
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
        </p>
      )}
      <div
        hidden={creating}
        className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm"
      >
        <form
          aria-label="Bộ lọc sản phẩm"
          onSubmit={(event) => {
            event.preventDefault();
            setRequest((previous) => ({
              filters: { ...previous.filters, search: query },
              page: 1,
            }));
          }}
          className="grid gap-3 border-b border-stone-200 p-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <label className="field">
            Tìm theo tên
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tên sản phẩm"
            />
          </label>
          <label className="field">
            Danh mục
            <select
              value={request.filters.category}
              onChange={(event) => {
                const value = event.target.value;
                setRequest((previous) => ({
                  filters: {
                    ...previous.filters,
                    search: query,
                    category: isProductCategory(value) ? value : '',
                  },
                  page: 1,
                }));
              }}
            >
              <option value="">Tất cả danh mục</option>
              <option value="DRINK">Nước</option>
              <option value="CAKE">Bánh ngọt</option>
              <option value="SNACK">Ăn vặt</option>
            </select>
          </label>
          <label className="field">
            Trạng thái
            <select
              value={request.filters.status}
              onChange={(event) => {
                const value = event.target.value;
                setRequest((previous) => ({
                  filters: {
                    ...previous.filters,
                    search: query,
                    status: isProductStatus(value) ? value : '',
                  },
                  page: 1,
                }));
              }}
            >
              <option value="">Mọi trạng thái</option>
              <option value="AVAILABLE">Đang bán</option>
              <option value="UNAVAILABLE">Ngừng bán</option>
            </select>
          </label>
          <div className="flex flex-wrap items-end gap-2">
            <button type="submit" className="button-secondary">
              Tìm kiếm
            </button>
            <button
              type="button"
              className="button-quiet"
              disabled={
                !query &&
                !request.filters.search &&
                !request.filters.category &&
                !request.filters.status
              }
              onClick={() => {
                setQuery('');
                setRequest({ filters: emptyFilters, page: 1 });
              }}
            >
              Xóa bộ lọc
            </button>
          </div>
        </form>
        {!current && (
          <p role="status" className="p-5 text-sm text-stone-600">
            Đang tải thực đơn…
          </p>
        )}
        {current?.error && (
          <div className="grid justify-items-start gap-3 p-5">
            <p role="alert" className="feedback-error">
              {current.error}
            </p>
            <button
              className="button-secondary"
              onClick={() => setRequest({ ...request })}
            >
              Thử lại
            </button>
          </div>
        )}
        {list && (
          <>
            {list.data.length === 0 ? (
              <div role="status" className="p-8 text-center">
                <p className="font-semibold">Không tìm thấy sản phẩm</p>
                <p className="mt-1 text-sm text-stone-600">
                  Thử từ khóa hoặc bộ lọc khác, hoặc quay lại trang trước.
                </p>
              </div>
            ) : (
              <ul
                aria-label="Danh sách sản phẩm"
                className="divide-y divide-stone-100"
              >
                {list.data.map((product) => (
                  <li
                    key={product.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-stone-50/60"
                  >
                    <div className="min-w-0 flex-1 basis-48">
                      <Link
                        className="rounded font-semibold break-words text-stone-950 underline decoration-stone-300 underline-offset-4 hover:decoration-amber-800"
                        to={`/products/${encodeURIComponent(product.id)}`}
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-sm text-stone-600">
                        {categoryLabels[product.category]}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${product.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-700'}`}
                    >
                      {productStatusLabels[product.status]}
                    </span>
                    <span className="text-right text-sm font-semibold tabular-nums">
                      {formatProductPrice(product.sellingPrice)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <nav
              aria-label="Phân trang sản phẩm"
              className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 p-5 text-sm"
            >
              <p role="status">
                {list.meta.total} sản phẩm · Trang {request.page} / {pageCount}
              </p>
              <div className="flex gap-2">
                <button
                  className="button-secondary"
                  disabled={request.page <= 1}
                  onClick={() =>
                    setRequest((previous) => ({
                      ...previous,
                      page: previous.page - 1,
                    }))
                  }
                >
                  Trang trước
                </button>
                <button
                  className="button-secondary"
                  disabled={request.page >= pageCount}
                  onClick={() =>
                    setRequest((previous) => ({
                      ...previous,
                      page: previous.page + 1,
                    }))
                  }
                >
                  Trang sau
                </button>
              </div>
            </nav>
          </>
        )}
      </div>
    </section>
  );
}
