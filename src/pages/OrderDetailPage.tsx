import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { apiErrorCode } from '../api/client';
import { readCheckoutSession } from '../features/billing/checkout-session';
import {
  addOrderItem,
  cancelOrder,
  changeOrderItem,
  readOrder,
  removeOrderItem,
} from '../features/orders/api';
import type { Order } from '../features/orders/api';
import { OrderProductForm } from '../features/orders/OrderProductForm';
import {
  dateTime,
  maxQuantity,
  money,
  orderStatusLabels,
  parseQuantity,
  useOrderError,
} from '../features/orders/presentation';
import { useAuth } from '../hooks/useAuth';

export function OrderDetailPage() {
  const { orderId } = useParams();
  const { user, accessToken } = useAuth();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  if (!orderId) return <Navigate to="/orders" replace />;
  return (
    <OrderDetail
      key={orderId}
      orderId={orderId}
      token={accessToken}
      isStaff={user.role === 'STAFF'}
    />
  );
}

function OrderDetail({
  orderId,
  token,
  isStaff,
}: {
  orderId: string;
  token: string;
  isStaff: boolean;
}) {
  const describe = useOrderError();
  const [order, setOrder] = useState<Order>();
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const action = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void readOrder(token, orderId, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setOrder(data);
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setLoadError(describe(error, 'Không thể tải chi tiết đơn.'));
      },
    );
    return () => controller.abort();
  }, [token, orderId, describe, attempt]);

  useEffect(() => () => action.current?.abort(), []);

  function reload() {
    setOrder(undefined);
    setLoadError('');
    setAttempt((value) => value + 1);
  }

  const editable = isStaff && order?.status === 'OPEN' && !order.isCheckingOut;
  const checkoutSession =
    order && isStaff ? readCheckoutSession(order.id) : null;

  async function save(
    change: (current: Order) => Promise<Order>,
    message: string,
    cancelling = false,
  ) {
    if (!order || !editable || action.current) return;
    const controller = new AbortController();
    action.current = controller;
    setSaving(true);
    setActionError('');
    setFeedback('');
    setConfirmCancel(false);
    try {
      const saved = await change(order);
      if (!controller.signal.aborted) {
        setOrder(saved);
        setFeedback(message);
      }
    } catch (error) {
      if (controller.signal.aborted) return;
      const code = apiErrorCode(error);
      setActionError(
        describe(
          error,
          cancelling
            ? 'Chưa xác nhận bàn đã được giải phóng. Hãy kiểm tra trạng thái đơn và bàn.'
            : 'Chưa xác nhận được thay đổi. Kiểm tra lại đơn trước khi thao tác tiếp.',
        ),
      );
      if (
        code !== 'PRODUCT_PRICE_CHANGED' &&
        code !== 'PRODUCT_UNAVAILABLE' &&
        code !== 'PRODUCT_NOT_FOUND'
      )
        reload();
    } finally {
      action.current = null;
      if (!controller.signal.aborted) setSaving(false);
    }
  }

  function handleQuantity(event: FormEvent<HTMLFormElement>, itemId: string) {
    event.preventDefault();
    const rawValue = new FormData(event.currentTarget).get('quantity');
    const quantity =
      typeof rawValue === 'string' ? parseQuantity(rawValue) : null;
    if (quantity === null) {
      setActionError('Số lượng phải là số nguyên dương hợp lệ.');
      return;
    }
    void save(
      (current) => changeOrderItem(token, current, itemId, quantity),
      'Đã cập nhật số lượng.',
    );
  }

  return (
    <div className="w-full space-y-5">
      <Link
        to="/orders"
        className="inline-flex rounded text-sm font-semibold text-[#624433] hover:underline"
      >
        ← Đơn hàng
      </Link>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-[#efe7dc] px-5 py-7 sm:px-8">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold tracking-tight text-[#493226]">
            Chi tiết đơn
          </h1>
          {order && (
            <p className="mt-2 break-all text-sm text-stone-700">
              Mã đơn {order.id}
            </p>
          )}
        </div>
        {order && (
          <span className="rounded-full bg-white px-3 py-1.5 text-sm font-medium">
            {order.isCheckingOut
              ? 'Đang thanh toán'
              : orderStatusLabels[order.status]}
          </span>
        )}
        {order &&
          isStaff &&
          (checkoutSession || (editable && order.items.length > 0)) && (
            <Link
              className="button-primary"
              to={`/orders/${order.id}/checkout`}
            >
              {checkoutSession ? 'Xem giao dịch' : 'Thanh toán'}
            </Link>
          )}
      </header>
      {actionError && (
        <p className="feedback-error" role="alert">
          {actionError}
        </p>
      )}
      {feedback && (
        <p
          className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800"
          role="status"
        >
          {feedback}
        </p>
      )}
      {saving && (
        <p role="status" className="text-sm text-stone-600">
          Đang lưu thay đổi…
        </p>
      )}
      {!order && !loadError && (
        <p role="status" className="text-sm text-stone-600">
          Đang tải chi tiết đơn…
        </p>
      )}
      {loadError && (
        <div className="flex flex-wrap items-center gap-3">
          <p className="feedback-error" role="alert">
            {loadError}
          </p>
          <button type="button" className="button-secondary" onClick={reload}>
            Thử tải lại
          </button>
        </div>
      )}
      {order && (
        <div
          className={`grid items-start gap-5 ${editable ? 'lg:grid-cols-[minmax(0,1fr)_19rem]' : ''}`}
        >
          <section
            aria-labelledby="ordered-items"
            className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-5">
              <div>
                <h2 id="ordered-items" className="text-lg font-semibold">
                  Món đã gọi
                </h2>
                <p
                  className="mt-1 text-sm text-stone-600"
                  title={order.tableId}
                >
                  Bàn {order.tableId.slice(0, 8)} ·{' '}
                  {dateTime.format(new Date(order.createdAt))}
                </p>
              </div>
              <button
                type="button"
                className="button-secondary"
                disabled={saving}
                onClick={reload}
              >
                Tải lại đơn
              </button>
            </div>
            {!order.items.length && (
              <p className="p-5 text-sm text-stone-600">Đơn chưa có món.</p>
            )}
            <ul className="divide-y divide-stone-100">
              {order.items.map((item) => (
                <li
                  key={item.id}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5"
                >
                  <div className="min-w-0">
                    <p className="break-words font-medium">
                      {item.productName}
                    </p>
                    <p className="mt-1 text-sm text-stone-600">
                      {item.quantity} × {money.format(item.unitPrice)}
                    </p>
                  </div>
                  <strong className="whitespace-nowrap text-sm">
                    {money.format(item.subtotal)}
                  </strong>
                  {editable && (
                    <div className="col-span-full flex flex-wrap items-end gap-2">
                      <form
                        className="flex flex-wrap items-end gap-2"
                        onSubmit={(event) => handleQuantity(event, item.id)}
                        key={order.version}
                      >
                        <label className="field w-24">
                          <span className="sr-only">
                            Số lượng {item.productName}
                          </span>
                          <input
                            type="number"
                            name="quantity"
                            min={1}
                            max={maxQuantity}
                            step={1}
                            defaultValue={item.quantity}
                            required
                            disabled={saving}
                          />
                        </label>
                        <button
                          type="submit"
                          className="button-secondary"
                          disabled={saving}
                        >
                          Cập nhật
                        </button>
                      </form>
                      <button
                        type="button"
                        className="button-quiet text-red-800"
                        aria-label={`Xóa ${item.productName}`}
                        disabled={saving}
                        onClick={() =>
                          void save(
                            (current) =>
                              removeOrderItem(token, current, item.id),
                            'Đã xóa món.',
                          )
                        }
                      >
                        Xóa món
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 border-t border-stone-100 bg-stone-50 p-5">
              <span className="font-semibold">Tổng tiền</span>
              <strong className="whitespace-nowrap text-xl text-[#493226]">
                {money.format(order.totalAmount)}
              </strong>
            </div>
          </section>
          {editable && (
            <div className="space-y-4">
              <OrderProductForm
                token={token}
                disabled={saving}
                onAdd={(productId, quantity) =>
                  void save(
                    (current) =>
                      addOrderItem(token, current, productId, quantity),
                    'Đã thêm món.',
                  )
                }
              />
              <section
                aria-label="Hủy đơn"
                className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5"
              >
                {confirmCancel ? (
                  <>
                    <p className="text-sm">
                      Xác nhận hủy đơn và giải phóng bàn?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className="button-primary"
                        onClick={() =>
                          void save(
                            (current) => cancelOrder(token, current),
                            'Đã hủy đơn.',
                            true,
                          )
                        }
                      >
                        Xác nhận hủy
                      </button>
                      <button
                        type="button"
                        className="button-secondary"
                        onClick={() => setConfirmCancel(false)}
                      >
                        Quay lại
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    type="button"
                    className="button-secondary w-full text-red-800"
                    disabled={saving}
                    onClick={() => setConfirmCancel(true)}
                  >
                    Hủy đơn
                  </button>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
