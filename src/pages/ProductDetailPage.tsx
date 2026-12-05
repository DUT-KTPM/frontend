import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Modal } from '../components/ui/Modal';
import {
  changeProductStatus,
  readProduct,
  updateProduct,
} from '../features/menu/api';
import { ProductForm } from '../features/menu/ProductForm';
import { productChanges } from '../features/menu/product-form';
import {
  categoryLabels,
  formatProductDate,
  formatProductPrice,
  productStatusLabels,
} from '../features/menu/presentation';
import type {
  CreateProductRequest,
  Product,
  UpdateProductRequest,
} from '../features/menu/types';
import { useMenuError } from '../features/menu/useMenuError';
import { useAuth } from '../hooks/useAuth';

export function ProductDetailPage() {
  const { user, accessToken } = useAuth();
  const { productId } = useParams();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  if (!productId) return <Navigate to="/products" replace />;
  return (
    <ProductDetails
      key={`${user.id}:${productId}`}
      token={accessToken}
      id={productId}
      canManage={user.role === 'MANAGER'}
    />
  );
}

function ProductDetails({
  token,
  id,
  canManage,
}: {
  token: string;
  id: string;
  canManage: boolean;
}) {
  const handleError = useMenuError();
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    attempt: number;
    product?: Product;
    error?: string;
  }>();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const statusButton = useRef<HTMLButtonElement>(null);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void readProduct(token, id, controller.signal).then(
      (product) => {
        if (!controller.signal.aborted) setResult({ attempt, product });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({ attempt, error: handleError(error) });
      },
    );
    return () => controller.abort();
  }, [token, id, attempt, handleError]);

  const current = result?.attempt === attempt ? result : undefined;
  const product = current?.product;

  function closeEditor() {
    setEditing(false);
    window.requestAnimationFrame(() => editButton.current?.focus());
  }
  function closeConfirmation() {
    setConfirming(false);
    window.requestAnimationFrame(() => statusButton.current?.focus());
  }

  async function perform(action: () => Promise<Product>, message: string) {
    if (!canManage || saving.current) return;
    saving.current = true;
    setPending(true);
    setActionError('');
    try {
      const updated = await action();
      setResult({ attempt, product: updated });
      if (editing) closeEditor();
      if (confirming) closeConfirmation();
      setSuccess(message);
    } catch (error) {
      setActionError(handleError(error));
    } finally {
      saving.current = false;
      setPending(false);
    }
  }

  async function save(values: CreateProductRequest) {
    if (!product || !canManage) return;
    let changes: UpdateProductRequest;
    try {
      changes = productChanges(product, values);
    } catch {
      setActionError('Hãy cập nhật ít nhất một thông tin trước khi lưu.');
      return;
    }
    await perform(
      () => updateProduct(token, id, changes),
      'Đã lưu thông tin sản phẩm.',
    );
  }

  return (
    <section className="grid w-full min-w-0 gap-5">
      <Link className="button-quiet justify-self-start" to="/products">
        ← Về thực đơn
      </Link>
      <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
        Chi tiết sản phẩm
      </h1>
      {!current && (
        <p role="status" className="text-sm text-stone-600">
          Đang tải sản phẩm…
        </p>
      )}
      {current?.error && (
        <div className="grid justify-items-start gap-3 rounded-2xl border border-stone-200 bg-white p-5">
          <p role="alert" className="feedback-error">
            {current.error}
          </p>
          <button
            className="button-secondary"
            onClick={() => setAttempt((previous) => previous + 1)}
          >
            Thử lại
          </button>
        </div>
      )}
      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {success}
        </p>
      )}
      {product && (
        <>
          {editing && canManage ? (
            <ProductForm
              product={product}
              pending={pending}
              error={actionError}
              onSave={save}
              onClose={closeEditor}
            />
          ) : (
            <div className="min-w-0 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#efe5da] px-5 py-6 sm:px-7">
                <h2 className="min-w-0 flex-1 basis-48 text-2xl font-semibold break-words text-stone-950">
                  {product.name}
                </h2>
                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${product.status === 'AVAILABLE' ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-700'}`}
                >
                  {productStatusLabels[product.status]}
                </span>
              </div>
              <dl className="grid gap-5 px-5 py-6 text-sm sm:grid-cols-2 sm:px-7">
                <div>
                  <dt className="text-stone-600">Danh mục</dt>
                  <dd className="mt-1 font-medium">
                    {categoryLabels[product.category]}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-600">Giá bán hiện tại</dt>
                  <dd className="mt-1 text-xl font-semibold tabular-nums">
                    {formatProductPrice(product.sellingPrice)}
                  </dd>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-stone-600">Mô tả</dt>
                  <dd className="mt-1 break-words whitespace-pre-wrap">
                    {product.description === null
                      ? 'Không có mô tả'
                      : product.description === ''
                        ? 'Mô tả trống'
                        : product.description}
                  </dd>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-stone-600">Đường dẫn ảnh</dt>
                  <dd className="mt-1 break-all">
                    {product.imageUrl === null
                      ? 'Không có ảnh'
                      : product.imageUrl === ''
                        ? 'Đường dẫn trống'
                        : product.imageUrl}
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-600">Ngày tạo</dt>
                  <dd className="mt-1">
                    <time dateTime={product.createdAt}>
                      {formatProductDate(new Date(product.createdAt))}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt className="text-stone-600">Cập nhật lần cuối</dt>
                  <dd className="mt-1">
                    <time dateTime={product.updatedAt}>
                      {formatProductDate(new Date(product.updatedAt))}
                    </time>
                  </dd>
                </div>
                <div className="min-w-0 sm:col-span-2">
                  <dt className="text-stone-600">Mã sản phẩm</dt>
                  <dd className="mt-1 break-all">{product.id}</dd>
                </div>
              </dl>
              {canManage && (
                <div className="flex flex-wrap gap-2 border-t border-stone-200 p-5 sm:px-7">
                  <button
                    ref={editButton}
                    className="button-primary"
                    onClick={() => {
                      setEditing(true);
                      setActionError('');
                      setSuccess('');
                    }}
                  >
                    Sửa thông tin / giá
                  </button>
                  <button
                    ref={statusButton}
                    className="button-secondary"
                    onClick={() => {
                      setConfirming(true);
                      setActionError('');
                      setSuccess('');
                    }}
                  >
                    {product.status === 'AVAILABLE' ? 'Ngừng bán' : 'Mở bán'}
                  </button>
                </div>
              )}
            </div>
          )}
          {confirming && canManage && (
            <Modal
              title={`${product.status === 'AVAILABLE' ? 'Ngừng bán' : 'Mở bán'} sản phẩm?`}
              description={
                product.status === 'AVAILABLE'
                  ? 'Sản phẩm sẽ không thể được thêm vào đơn. Các món và giá đã ghi nhận trong đơn cũ vẫn được giữ nguyên.'
                  : 'Sản phẩm sẽ có thể được thêm vào đơn với giá bán hiện tại.'
              }
              busy={pending}
              onClose={closeConfirmation}
            >
              <p className="font-semibold break-words">{product.name}</p>
              {actionError && (
                <p role="alert" className="feedback-error">
                  {actionError}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  autoFocus
                  className="button-secondary"
                  disabled={pending}
                  onClick={closeConfirmation}
                >
                  Hủy
                </button>
                <button
                  className="button-primary"
                  disabled={pending}
                  onClick={() => {
                    const status =
                      product.status === 'AVAILABLE'
                        ? 'UNAVAILABLE'
                        : 'AVAILABLE';
                    void perform(
                      () => changeProductStatus(token, id, { status }),
                      status === 'AVAILABLE'
                        ? 'Đã mở bán sản phẩm.'
                        : 'Đã ngừng bán sản phẩm.',
                    );
                  }}
                >
                  {pending
                    ? 'Đang lưu…'
                    : product.status === 'AVAILABLE'
                      ? 'Xác nhận ngừng bán'
                      : 'Xác nhận mở bán'}
                </button>
              </div>
            </Modal>
          )}
        </>
      )}
    </section>
  );
}
