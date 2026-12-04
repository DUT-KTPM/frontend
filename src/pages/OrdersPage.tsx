import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { apiErrorCode } from '../api/client';
import {
  createOrder,
  findActiveOrder,
  listOrders,
  listOrderTables,
  orderStatuses,
} from '../features/orders/api';
import type {
  CreateOrderInput,
  Order,
  OrderFilters,
  OrderTable,
} from '../features/orders/api';
import {
  dateTime,
  money,
  orderStatusLabels,
  useOrderError,
} from '../features/orders/presentation';
import { useAuth } from '../hooks/useAuth';
import type { PaginatedResponse } from '../types/api';

export function OrdersPage() {
  const { user, accessToken } = useAuth();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  return (
    <OrderDirectory token={accessToken} canCreate={user.role === 'STAFF'} />
  );
}

function OrderDirectory({
  token,
  canCreate,
}: {
  token: string;
  canCreate: boolean;
}) {
  const navigate = useNavigate();
  const describe = useOrderError();
  const [filters, setFilters] = useState<OrderFilters>({
    page: 1,
    status: '',
    tableId: '',
  });
  const [result, setResult] = useState<{
    filters: OrderFilters;
    data?: PaginatedResponse<Order>;
    error?: string;
  }>();
  const [tables, setTables] = useState<OrderTable[]>([]);
  const [tableError, setTableError] = useState('');
  const [tableAttempt, setTableAttempt] = useState(0);
  const [selectedTable, setSelectedTable] = useState('');
  const [busy, setBusy] = useState(false);
  const [tableMessage, setTableMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const drafts = useRef(new Map<string, CreateOrderInput>());
  const action = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void listOrders(token, filters, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ filters, data });
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setResult({
            filters,
            error: describe(error, 'Không thể tải danh sách đơn hàng.'),
          });
      },
    );
    return () => controller.abort();
  }, [token, filters, describe]);

  useEffect(() => {
    const controller = new AbortController();
    void listOrderTables(token, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setTables(data);
          setTableError('');
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted)
          setTableError(describe(error, 'Chưa tải được danh sách bàn.'));
      },
    );
    return () => controller.abort();
  }, [token, describe, tableAttempt]);

  useEffect(() => () => action.current?.abort(), []);

  const current = result?.filters === filters ? result : undefined;
  const orders = current?.data;
  const pages = Math.max(
    1,
    Math.ceil((orders?.meta.total ?? 0) / (orders?.meta.limit ?? 20)),
  );
  const selected = tables.find((table) => table.id === selectedTable);

  async function handleTable(create: boolean) {
    if (
      !selected ||
      action.current ||
      (create && (!canCreate || selected.status !== 'AVAILABLE'))
    )
      return;
    const controller = new AbortController();
    action.current = controller;
    setBusy(true);
    setTableMessage('');
    setActionError('');
    try {
      let order: Order | null;
      if (create) {
        const draft = drafts.current.get(selected.id) ?? {
          tableId: selected.id,
          orderId: crypto.randomUUID(),
        };
        drafts.current.set(selected.id, draft);
        order = await createOrder(token, draft);
        drafts.current.delete(selected.id);
      } else {
        order = await findActiveOrder(token, selected.id, controller.signal);
      }
      if (controller.signal.aborted) return;
      if (order) void navigate(`/orders/${order.id}`);
      else setTableMessage('Bàn này chưa có đơn đang mở.');
    } catch (error) {
      if (controller.signal.aborted) return;
      if (create && apiErrorCode(error) === 'IDEMPOTENCY_KEY_REUSED')
        drafts.current.delete(selected.id);
      setActionError(
        describe(
          error,
          create
            ? 'Chưa xác nhận được kết quả tạo đơn. Hãy kiểm tra đơn của bàn hoặc thử lại trên cùng bàn.'
            : 'Không thể kiểm tra đơn đang mở của bàn.',
        ),
      );
    } finally {
      action.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-6">
      <header className="rounded-2xl border border-stone-200 bg-[#efe7dc] px-5 py-7 sm:px-8">
        <h1 className="text-3xl font-semibold tracking-tight text-[#493226] sm:text-4xl">
          Đơn hàng
        </h1>
      </header>

      <section
        aria-labelledby="orders-by-table"
        className="space-y-3 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
      >
        <h2 id="orders-by-table" className="text-lg font-semibold">
          Đơn theo bàn
        </h2>
        {tableError && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="feedback-error" role="alert">
              {tableError}
            </p>
            <button
              type="button"
              className="button-secondary"
              onClick={() => setTableAttempt((n) => n + 1)}
            >
              Thử tải lại bàn
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-end gap-3">
          <label className="field w-full sm:w-64">
            Bàn phục vụ
            <select
              value={selectedTable}
              disabled={busy || !tables.length}
              onChange={(event) => {
                setSelectedTable(event.target.value);
                setTableMessage('');
                setActionError('');
              }}
            >
              <option value="">Chọn bàn</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.name} ·{' '}
                  {table.status === 'AVAILABLE'
                    ? 'Trống'
                    : table.status === 'OCCUPIED'
                      ? 'Có khách'
                      : 'Ngừng phục vụ'}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button-secondary"
            disabled={!selected || busy}
            onClick={() => void handleTable(false)}
          >
            Mở đơn hiện tại
          </button>
          {canCreate && (
            <button
              type="button"
              className="button-primary"
              disabled={selected?.status !== 'AVAILABLE' || busy}
              onClick={() => void handleTable(true)}
            >
              Tạo đơn
            </button>
          )}
        </div>
        {busy && (
          <p role="status" className="text-sm text-stone-600">
            Đang xử lý…
          </p>
        )}
        {tableMessage && (
          <p role="status" className="text-sm text-stone-600">
            {tableMessage}
          </p>
        )}
        {actionError && (
          <p role="alert" className="feedback-error">
            {actionError}
          </p>
        )}
      </section>

      <section
        aria-labelledby="order-history"
        className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 p-5 sm:p-6">
          <h2 id="order-history" className="text-lg font-semibold">
            Lịch sử đơn hàng
          </h2>
          <div className="flex flex-wrap gap-3">
            {tables.length > 0 && (
              <label className="field">
                Lọc theo bàn
                <select
                  value={filters.tableId}
                  onChange={(event) =>
                    setFilters({
                      ...filters,
                      page: 1,
                      tableId: event.target.value,
                    })
                  }
                >
                  <option value="">Tất cả bàn</option>
                  {tables.map((table) => (
                    <option key={table.id} value={table.id}>
                      {table.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="field">
              Trạng thái
              <select
                value={filters.status}
                onChange={(event) => {
                  const status =
                    orderStatuses.find(
                      (value) => value === event.target.value,
                    ) ?? '';
                  setFilters({ ...filters, page: 1, status });
                }}
              >
                <option value="">Tất cả trạng thái</option>
                {orderStatuses.map((status) => (
                  <option key={status} value={status}>
                    {orderStatusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
        {!current && (
          <p
            className="border-t border-stone-100 p-6 text-sm text-stone-600"
            role="status"
          >
            Đang tải đơn hàng…
          </p>
        )}
        {current?.error && (
          <div className="flex flex-wrap items-center gap-3 border-t border-stone-100 p-6">
            <p className="feedback-error" role="alert">
              {current.error}
            </p>
            <button
              type="button"
              className="button-secondary"
              onClick={() => setFilters({ ...filters })}
            >
              Thử tải lại
            </button>
          </div>
        )}
        {orders && !orders.data.length && (
          <p className="border-t border-stone-100 p-6 text-sm text-stone-600">
            Chưa có đơn hàng phù hợp.
          </p>
        )}
        {orders && orders.data.length > 0 && (
          <ul className="divide-y divide-stone-100 border-t border-stone-100">
            {orders.data.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/orders/${order.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-stone-50 focus-visible:outline-offset-[-3px] sm:grid-cols-[minmax(0,1fr)_9rem_8rem] sm:px-6"
                >
                  <div className="min-w-0">
                    <p
                      className="truncate text-sm font-semibold"
                      title={order.tableId}
                    >
                      {tables.find((table) => table.id === order.tableId)
                        ?.name ?? `Bàn ${order.tableId.slice(0, 8)}`}
                    </p>
                    <p className="text-xs text-stone-600">
                      {dateTime.format(new Date(order.createdAt))} · #
                      {order.id.slice(0, 8)}
                    </p>
                  </div>
                  <span className="justify-self-start rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700">
                    {order.isCheckingOut
                      ? 'Đang thanh toán'
                      : orderStatusLabels[order.status]}
                  </span>
                  <strong className="justify-self-end whitespace-nowrap text-sm">
                    {money.format(order.totalAmount)}
                  </strong>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {orders && pages > 1 && (
          <nav
            aria-label="Phân trang đơn hàng"
            className="flex items-center justify-end gap-2 border-t border-stone-100 p-4"
          >
            <button
              type="button"
              className="button-secondary"
              disabled={filters.page <= 1}
              onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
            >
              Trước
            </button>
            <span className="px-1 text-sm text-stone-600">
              {filters.page} / {pages}
            </span>
            <button
              type="button"
              className="button-secondary"
              disabled={filters.page >= pages}
              onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
            >
              Sau
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
