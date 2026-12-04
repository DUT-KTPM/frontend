import { useEffect, useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import * as RadioGroup from '@radix-ui/react-radio-group';
import { Link, Navigate, useParams } from 'react-router';
import { apiErrorCode } from '../api/client';
import {
  Button,
  Card,
  Feedback,
  PageHeader,
} from '../components/ui/primitives';
import { checkoutOrder, previewOrder } from '../features/billing/api';
import type { Invoice, PaymentMethod, Preview } from '../features/billing/api';
import {
  readCheckoutSession,
  saveCheckoutSession,
} from '../features/billing/checkout-session';
import type { CheckoutSession } from '../features/billing/checkout-session';
import { InvoiceItems } from '../features/billing/InvoiceItems';
import {
  paymentLabels,
  useBillingError,
} from '../features/billing/presentation';
import { money } from '../features/orders/presentation';
import { useAuth } from '../hooks/useAuth';
import type { ApiErrorResponse } from '../types/api';

export function CheckoutPage() {
  const { user, accessToken } = useAuth();
  const { orderId } = useParams();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  if (user.role !== 'STAFF' || !orderId)
    return <Navigate to="/orders" replace />;
  return (
    <Checkout
      key={orderId}
      token={accessToken}
      staffId={user.id}
      orderId={orderId}
    />
  );
}

const rejectedBeforePayment = new Set([
  'VALIDATION_ERROR',
  'VERSION_CONFLICT',
  'PAYMENT_AMOUNT_CHANGED',
  'ORDER_IS_EMPTY',
  'ORDER_NOT_FOUND',
  'ORDER_ALREADY_CANCELLED',
]);

function Checkout({
  token,
  staffId,
  orderId,
}: {
  token: string;
  staffId: string;
  orderId: string;
}) {
  const describe = useBillingError();
  const [session, setSession] = useState(() => readCheckoutSession(orderId));
  const [preview, setPreview] = useState<Preview>();
  const [invoice, setInvoice] = useState<Invoice>();
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [loading, setLoading] = useState(!session);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  const pending = session?.state === 'pending' ? session.attempt : undefined;
  const foreignAttempt = pending && pending.staffId !== staffId;
  const mayPreview = !session;

  useEffect(() => {
    if (!mayPreview) return;
    const controller = new AbortController();
    void previewOrder(token, orderId, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) {
          setPreview(data);
          setLoading(false);
        }
      },
      (cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(describe(cause, 'Không thể tải thông tin thanh toán.'));
          setLoading(false);
        }
      },
    );
    return () => controller.abort();
  }, [attempt, describe, mayPreview, orderId, token]);

  function refreshPreview() {
    setError('');
    setPreview(undefined);
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  async function confirm() {
    if (
      submitting.current ||
      foreignAttempt ||
      (!pending && (session || !preview || loading))
    )
      return;
    const active =
      pending ??
      (preview && {
        staffId,
        checkoutId: crypto.randomUUID(),
        body: {
          paymentMethod: method,
          expectedOrderVersion: preview.orderVersion,
          expectedTotal: preview.totalAmount,
        },
      });
    if (!active) return;
    const started: CheckoutSession = { state: 'pending', attempt: active };
    try {
      saveCheckoutSession(orderId, started);
    } catch {
      setError(
        'Không thể lưu mã giao dịch trong trình duyệt. Chưa gửi yêu cầu thanh toán.',
      );
      return;
    }
    submitting.current = true;
    setSession(started);
    setError('');
    setBusy(true);
    let next: CheckoutSession | null = started;
    try {
      const paid = await checkoutOrder(
        token,
        orderId,
        active.checkoutId,
        active.body,
      );
      setInvoice(paid.invoice);
      next = {
        state: paid.replayed ? 'recorded' : 'complete',
        invoiceId: paid.invoice.id,
      };
    } catch (cause) {
      const details = isAxiosError<ApiErrorResponse>(cause)
        ? cause.response?.data?.error?.details
        : undefined;
      const code = apiErrorCode(cause);
      if (details?.paymentRecorded === true) {
        next = {
          state: 'recorded',
          invoiceId:
            typeof details.invoiceId === 'string'
              ? details.invoiceId
              : undefined,
        };
      } else if (
        details?.manualReconciliationRequired === true ||
        code === 'IDEMPOTENCY_KEY_REUSED' ||
        code === 'ORDER_ALREADY_PAID'
      ) {
        next = { state: 'review', checkoutId: active.checkoutId };
      } else if (!pending && code && rejectedBeforePayment.has(code)) {
        next = null;
        setPreview(undefined);
        setLoading(true);
        setError(describe(cause, 'Hãy kiểm tra lại thông tin thanh toán.'));
      } else {
        setError(
          describe(
            cause,
            'Chưa xác định được kết quả. Kiểm tra lại giao dịch này, không thu tiền lần nữa.',
          ),
        );
      }
    } finally {
      try {
        saveCheckoutSession(orderId, next);
      } catch {
        setError(
          'Không thể cập nhật kết quả trong trình duyệt. Hãy ghi lại mã hóa đơn (nếu có) để đối soát.',
        );
      }
      setSession(next);
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="w-full space-y-5">
      <Link className="button-quiet" to={`/orders/${orderId}`}>
        ← Chi tiết đơn
      </Link>
      <PageHeader title="Thanh toán đơn hàng" />
      {error && <Feedback error>{error}</Feedback>}
      {!session && loading && (
        <Feedback>Đang tải thông tin thanh toán…</Feedback>
      )}
      {!session && !loading && !preview && (
        <Button onClick={refreshPreview}>Tải lại thông tin</Button>
      )}
      {session?.state === 'recorded' && (
        <Feedback error>
          Đã ghi nhận thanh toán. Đơn hoặc bàn có thể chưa cập nhật. Không thu
          tiền lại, cần đối soát
          {session.invoiceId ? ` hóa đơn ${session.invoiceId}` : ''}.
        </Feedback>
      )}
      {session?.state === 'review' && (
        <Feedback error>
          Hãy kiểm tra đơn và đối soát hóa đơn trước khi tiếp tục. Không thu
          tiền lại.
          {session.checkoutId && (
            <span className="mt-1 block break-all">
              Mã giao dịch {session.checkoutId}
            </span>
          )}
        </Feedback>
      )}
      {session?.state === 'complete' && (
        <Card className="space-y-4">
          <Feedback>
            Đã ghi nhận thanh toán. Hóa đơn {session.invoiceId}.
          </Feedback>
          {invoice && (
            <>
              <p className="text-sm text-stone-600">
                {paymentLabels[invoice.paymentMethod]}
              </p>
              <InvoiceItems items={invoice.items} total={invoice.totalAmount} />
            </>
          )}
        </Card>
      )}
      {pending && (
        <Card className="space-y-4">
          <p className="font-medium">
            {paymentLabels[pending.body.paymentMethod]} ·{' '}
            {money.format(pending.body.expectedTotal)}
          </p>
          <p className="break-all text-sm text-stone-600">
            Mã giao dịch {pending.checkoutId}
          </p>
          <Feedback>
            {busy
              ? 'Đang xác nhận giao dịch…'
              : foreignAttempt
                ? 'Cần chính tài khoản đã gửi yêu cầu để kiểm tra lại giao dịch.'
                : 'Chỉ kiểm tra lại yêu cầu cũ. Không thu tiền thêm.'}
          </Feedback>
          <Button
            disabled={busy || Boolean(foreignAttempt)}
            onClick={() => void confirm()}
          >
            Kiểm tra lại giao dịch
          </Button>
        </Card>
      )}
      {!session && preview && (
        <Card className="space-y-5">
          <InvoiceItems items={preview.items} total={preview.totalAmount} />
          <RadioGroup.Root
            aria-label="Phương thức thanh toán"
            value={method}
            onValueChange={(value) => {
              if (value === 'CASH' || value === 'BANK_TRANSFER')
                setMethod(value);
            }}
            className="grid gap-2 sm:grid-cols-2"
          >
            {Object.entries(paymentLabels).map(([value, label]) => (
              <label
                key={value}
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-300 p-3 has-data-[state=checked]:border-amber-800 has-data-[state=checked]:bg-amber-50"
              >
                <RadioGroup.Item
                  value={value}
                  className="size-4 shrink-0 rounded-full border border-stone-500"
                >
                  <RadioGroup.Indicator className="mx-auto block size-2 rounded-full bg-amber-900" />
                </RadioGroup.Item>
                {label}
              </label>
            ))}
          </RadioGroup.Root>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => void confirm()}
          >
            Xác nhận đã nhận tiền
          </Button>
        </Card>
      )}
    </div>
  );
}
