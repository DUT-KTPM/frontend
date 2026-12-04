import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { apiErrorCode } from '../api/client';
import { Modal } from '../components/ui/Modal';
import {
  Badge,
  Button,
  Card,
  Feedback,
  PageHeader,
} from '../components/ui/primitives';
import { useOrderError, maxQuantity } from '../features/orders/presentation';
import {
  changeTableStatus,
  listTables,
  saveTable,
} from '../features/tables/api';
import type { Table, TableStatus } from '../features/tables/api';
import { useAuth } from '../hooks/useAuth';

const status = {
  AVAILABLE: { label: 'Còn trống', tone: 'green' },
  OCCUPIED: { label: 'Đang sử dụng', tone: 'amber' },
  INACTIVE: { label: 'Ngừng sử dụng', tone: 'gray' },
} as const;

type Action =
  | { type: 'create' }
  | { type: 'edit' | 'activate' | 'deactivate'; table: Table };

export function TablesPage() {
  const { user, accessToken } = useAuth();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  return <Tables token={accessToken} canCreate={user.role === 'MANAGER'} />;
}

function Tables({ token, canCreate }: { token: string; canCreate: boolean }) {
  const describeError = useOrderError();
  const [tables, setTables] = useState<Table[]>();
  const [attempt, setAttempt] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [filter, setFilter] = useState<TableStatus | 'ALL'>('ALL');
  const [action, setAction] = useState<Action>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const actionTrigger = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void listTables(token, controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setTables(data);
      },
      (cause: unknown) => {
        if (!controller.signal.aborted)
          setLoadError(describeError(cause, 'Không thể tải danh sách bàn.'));
      },
    );
    return () => controller.abort();
  }, [attempt, describeError, token]);

  function reload() {
    setTables(undefined);
    setLoadError('');
    setAttempt((value) => value + 1);
  }

  function open(next: Action) {
    actionTrigger.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setError('');
    setAction(next);
  }

  function close() {
    setAction(undefined);
    requestAnimationFrame(() => {
      if (actionTrigger.current?.isConnected) actionTrigger.current.focus();
      else document.getElementById('table-status-filter')?.focus();
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!action || saving.current) return;
    saving.current = true;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      let saved: Table;
      if (action.type === 'activate' || action.type === 'deactivate') {
        saved = await changeTableStatus(token, action.table.id, action.type);
      } else {
        const form = new FormData(event.currentTarget);
        const name = String(form.get('name') ?? '').trim();
        const capacity = Number(form.get('capacity'));
        if (
          !name ||
          name.length > 50 ||
          !Number.isInteger(capacity) ||
          capacity < 1 ||
          capacity > maxQuantity
        ) {
          setError(
            'Nhập tên bàn từ 1 đến 50 ký tự và sức chứa là số nguyên dương.',
          );
          return;
        }
        if (action.type === 'edit') {
          const fields = {
            ...(name !== action.table.name && { name }),
            ...(capacity !== action.table.capacity && { capacity }),
          };
          if (!Object.keys(fields).length) {
            setError('Hãy thay đổi tên bàn hoặc sức chứa trước khi lưu.');
            return;
          }
          saved = await saveTable(token, fields, action.table.id);
        } else {
          saved = await saveTable(token, { name, capacity });
        }
      }
      setTables((current) =>
        current?.some((table) => table.id === saved.id)
          ? current.map((table) => (table.id === saved.id ? saved : table))
          : [...(current ?? []), saved],
      );
      setNotice(`Đã lưu thay đổi cho ${saved.name}.`);
      close();
    } catch (cause) {
      const code = apiErrorCode(cause);
      setError(
        code === 'TABLE_NAME_EXISTS'
          ? 'Tên bàn đã được sử dụng.'
          : describeError(
              cause,
              'Không thể lưu thay đổi. Hãy tải lại danh sách để kiểm tra trạng thái bàn.',
            ),
      );
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  const visible = tables?.filter(
    (table) => filter === 'ALL' || table.status === filter,
  );
  const editing = action?.type === 'edit' ? action.table : undefined;
  const isForm = action?.type === 'create' || action?.type === 'edit';
  const title =
    action?.type === 'create'
      ? 'Thêm bàn'
      : action?.type === 'edit'
        ? 'Sửa bàn'
        : action?.type === 'activate'
          ? 'Kích hoạt bàn'
          : 'Ngừng sử dụng bàn';

  return (
    <div className="w-full space-y-5">
      <PageHeader title="Quản lý bàn">
        {canCreate && (
          <Button
            variant="primary"
            disabled={!tables}
            onClick={() => open({ type: 'create' })}
          >
            Thêm bàn
          </Button>
        )}
      </PageHeader>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <label className="field">
          Trạng thái
          <select
            id="table-status-filter"
            value={filter}
            onChange={(event) => {
              const value = event.currentTarget.value;
              if (
                value === 'ALL' ||
                value === 'AVAILABLE' ||
                value === 'OCCUPIED' ||
                value === 'INACTIVE'
              )
                setFilter(value);
            }}
          >
            <option value="ALL">Tất cả bàn</option>
            {Object.entries(status).map(([value, info]) => (
              <option key={value} value={value}>
                {info.label}
              </option>
            ))}
          </select>
        </label>
        <Button onClick={reload}>Tải lại</Button>
      </div>
      {notice && <Feedback>{notice}</Feedback>}
      {loadError ? (
        <Feedback error>{loadError}</Feedback>
      ) : !visible ? (
        <Feedback>Đang tải danh sách bàn…</Feedback>
      ) : visible.length === 0 ? (
        <Feedback>Không có bàn phù hợp.</Feedback>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((table) => (
            <Card key={table.id} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h2 className="break-all text-lg font-semibold">
                  {table.name}
                </h2>
                <Badge tone={status[table.status].tone}>
                  {status[table.status].label}
                </Badge>
              </div>
              <p className="text-sm text-stone-600">
                Sức chứa {table.capacity} khách
              </p>
              {table.currentOrderId && (
                <Link
                  className="text-sm font-medium text-[#624433] underline"
                  to={`/orders/${table.currentOrderId}`}
                >
                  Xem đơn hiện tại
                </Link>
              )}
              <div className="mt-auto flex flex-wrap gap-2">
                <Button onClick={() => open({ type: 'edit', table })}>
                  Sửa
                </Button>
                {table.status === 'AVAILABLE' && (
                  <Button onClick={() => open({ type: 'deactivate', table })}>
                    Ngừng sử dụng
                  </Button>
                )}
                {table.status === 'INACTIVE' && (
                  <Button onClick={() => open({ type: 'activate', table })}>
                    Kích hoạt lại
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      {action && (
        <Modal
          title={title}
          description={
            isForm
              ? 'Nhập tên bàn và số khách có thể ngồi.'
              : `Xác nhận thay đổi trạng thái của ${action.table.name}?`
          }
          busy={busy}
          onClose={close}
        >
          <form className="space-y-4" onSubmit={(event) => void submit(event)}>
            {isForm && (
              <fieldset className="space-y-4" disabled={busy}>
                <label className="field">
                  Tên bàn
                  <input
                    name="name"
                    defaultValue={editing?.name}
                    maxLength={50}
                    required
                  />
                </label>
                <label className="field">
                  Sức chứa
                  <input
                    name="capacity"
                    type="number"
                    min={1}
                    max={maxQuantity}
                    step={1}
                    defaultValue={editing?.capacity}
                    required
                  />
                </label>
              </fieldset>
            )}
            {error && <Feedback error>{error}</Feedback>}
            <div className="flex justify-end gap-2">
              <Button disabled={busy} onClick={close}>
                Hủy
              </Button>
              <Button variant="primary" type="submit" disabled={busy}>
                {busy ? 'Đang lưu…' : isForm ? 'Lưu' : 'Xác nhận'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
