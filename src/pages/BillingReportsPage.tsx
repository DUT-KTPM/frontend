import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import {
  Button,
  Card,
  Feedback,
  PageHeader,
} from '../components/ui/primitives';
import {
  listInvoices,
  readDailyRevenue,
  readInvoice,
} from '../features/billing/api';
import { InvoiceItems } from '../features/billing/InvoiceItems';
import {
  paidAtFormat,
  paymentLabels,
  useBillingError,
} from '../features/billing/presentation';
import { money } from '../features/orders/presentation';
import { useAuth } from '../hooks/useAuth';

function useBillingData<T>(
  load: (signal: AbortSignal) => Promise<T>,
  fallback: string,
) {
  const describe = useBillingError();
  const [data, setData] = useState<T>();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal).then(
      (result) => {
        if (!controller.signal.aborted) setData(result);
      },
      (cause: unknown) => {
        if (!controller.signal.aborted) setError(describe(cause, fallback));
      },
    );
    return () => controller.abort();
  }, [attempt, describe, fallback, load]);

  function retry() {
    setError('');
    setAttempt((value) => value + 1);
  }

  return { data, error, retry };
}

function LoadFeedback({ error, retry }: { error: string; retry: () => void }) {
  return error ? (
    <div className="flex flex-wrap items-center gap-3">
      <Feedback error>{error}</Feedback>
      <Button onClick={retry}>Thử lại</Button>
    </div>
  ) : (
    <Feedback>Đang tải…</Feedback>
  );
}

function Invoices({ token }: { token: string }) {
  const [date, setDate] = useState('');
  const [page, setPage] = useState(1);
  return (
    <div className="w-full space-y-5">
      <PageHeader title="Hóa đơn" />
      <div className="flex flex-wrap items-end gap-3">
        <label className="field">
          Ngày thanh toán
          <input
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.currentTarget.value);
              setPage(1);
            }}
          />
        </label>
        {date && (
          <Button
            onClick={() => {
              setDate('');
              setPage(1);
            }}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>
      <InvoiceList
        key={`${date}/${page}`}
        token={token}
        date={date}
        page={page}
        setPage={setPage}
      />
    </div>
  );
}

function InvoiceList({
  token,
  date,
  page,
  setPage,
}: {
  token: string;
  date: string;
  page: number;
  setPage: (value: number) => void;
}) {
  const load = useCallback(
    (signal: AbortSignal) => listInvoices(token, page, date, signal),
    [token, date, page],
  );
  const result = useBillingData(load, 'Không thể tải danh sách hóa đơn.');
  if (!result.data) return <LoadFeedback {...result} />;
  const { data, meta } = result.data;
  const pageCount = Math.max(1, Math.ceil(meta.total / meta.limit));

  return (
    <Card className="space-y-4">
      {data.length === 0 ? (
        <Feedback>Không có hóa đơn trong trang này.</Feedback>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 bg-stone-50 text-stone-700">
              <tr>
                <th scope="col" className="p-3">
                  Hóa đơn
                </th>
                <th scope="col" className="p-3">
                  Thời gian
                </th>
                <th scope="col" className="p-3">
                  Phương thức
                </th>
                <th scope="col" className="p-3 text-right">
                  Tổng tiền
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {data.map((invoice) => (
                <tr key={invoice.id}>
                  <td className="p-3">
                    <Link
                      to={`/billing/invoices/${invoice.id}`}
                      title={invoice.id}
                      className="font-semibold text-[#624433] underline"
                    >
                      {invoice.id.slice(0, 8)}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {paidAtFormat.format(new Date(invoice.paidAt))}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    {paymentLabels[invoice.paymentMethod]}
                  </td>
                  <td className="whitespace-nowrap p-3 text-right font-semibold">
                    {money.format(invoice.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>
          Trang {meta.page} / {pageCount} · {meta.total} hóa đơn
        </span>
        <div className="flex gap-2">
          <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Trang trước
          </Button>
          <Button
            disabled={page >= pageCount}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </Button>
        </div>
      </div>
    </Card>
  );
}

function InvoiceDetail({ token, id }: { token: string; id: string }) {
  const load = useCallback(
    (signal: AbortSignal) => readInvoice(token, id, signal),
    [token, id],
  );
  const result = useBillingData(load, 'Không thể tải chi tiết hóa đơn.');
  const invoice = result.data;
  return (
    <div className="w-full space-y-5">
      <Link className="button-quiet" to="/billing/invoices">
        ← Hóa đơn
      </Link>
      <PageHeader title="Chi tiết hóa đơn" />
      {!invoice ? (
        <LoadFeedback {...result} />
      ) : (
        <Card className="space-y-4">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-semibold">Mã hóa đơn</dt>
              <dd className="break-all">{invoice.id}</dd>
            </div>
            <div>
              <dt className="font-semibold">Đơn hàng</dt>
              <dd>
                <Link
                  className="break-all text-[#624433] underline"
                  to={`/orders/${invoice.orderId}`}
                >
                  {invoice.orderId}
                </Link>
              </dd>
            </div>
            <div>
              <dt className="font-semibold">Thời gian thanh toán</dt>
              <dd>{paidAtFormat.format(new Date(invoice.paidAt))}</dd>
            </div>
            <div>
              <dt className="font-semibold">Phương thức</dt>
              <dd>{paymentLabels[invoice.paymentMethod]}</dd>
            </div>
          </dl>
          <InvoiceItems items={invoice.items} total={invoice.totalAmount} />
        </Card>
      )}
    </div>
  );
}

function Revenue({ token }: { token: string }) {
  const [date, setDate] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'short',
    }).format(new Date()),
  );
  return (
    <div className="w-full space-y-5">
      <PageHeader title="Doanh thu ngày" />
      <label className="field max-w-52">
        Ngày báo cáo
        <input
          type="date"
          value={date}
          onChange={(event) => setDate(event.currentTarget.value)}
        />
      </label>
      {date ? (
        <RevenueTotals key={date} token={token} date={date} />
      ) : (
        <Feedback>Chọn ngày để xem doanh thu.</Feedback>
      )}
    </div>
  );
}

function RevenueTotals({ token, date }: { token: string; date: string }) {
  const load = useCallback(
    (signal: AbortSignal) => readDailyRevenue(token, date, signal),
    [token, date],
  );
  const result = useBillingData(load, 'Không thể tải doanh thu.');
  const revenue = result.data;
  if (!revenue) return <LoadFeedback {...result} />;
  const totals = [
    ['Tổng doanh thu', money.format(revenue.totalRevenue)],
    ['Số hóa đơn', new Intl.NumberFormat('vi-VN').format(revenue.invoiceCount)],
    ['Tiền mặt', money.format(revenue.cashRevenue)],
    ['Chuyển khoản', money.format(revenue.bankTransferRevenue)],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {totals.map(([label, value]) => (
        <Card key={label}>
          <h2 className="text-sm font-medium text-stone-600">{label}</h2>
          <p className="mt-3 break-words text-2xl font-semibold text-[#493226]">
            {value}
          </p>
        </Card>
      ))}
    </div>
  );
}

export function BillingReportsPage({
  view,
}: {
  view: 'invoices' | 'invoice' | 'revenue';
}) {
  const { user, accessToken } = useAuth();
  const { invoiceId } = useParams();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  if (user.role !== 'MANAGER') return <Navigate to="/account" replace />;
  if (view === 'revenue') return <Revenue token={accessToken} />;
  if (view === 'invoice' && invoiceId)
    return <InvoiceDetail key={invoiceId} id={invoiceId} token={accessToken} />;
  return <Invoices token={accessToken} />;
}
