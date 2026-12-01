import { useCallback, useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { apiErrorCode, describeApiError } from '../api/client';
import { EmployeeForm } from '../features/users/EmployeeForm';
import {
  createEmployee,
  listEmployees,
  roleLabels,
  setEmployeeStatus,
  statusLabels,
  updateEmployee,
} from '../features/users/api';
import type {
  Employee,
  EmployeeFilters,
  EmployeeProfile,
  NewEmployee,
} from '../features/users/api';
import { useAuth } from '../hooks/useAuth';
import type { PaginatedResponse } from '../types/api';

const emptyFilters: EmployeeFilters = { q: '', role: '', status: '' };
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short' });

export function EmployeesPage() {
  const auth = useAuth();
  if (!auth.user || !auth.accessToken) return <Navigate to="/login" replace />;
  if (auth.user.role !== 'MANAGER') return <Navigate to="/account" replace />;
  return <EmployeeDirectory token={auth.accessToken} />;
}

function EmployeeDirectory({ token }: { token: string }) {
  const { user, endSession, updateUser } = useAuth();
  const [query, setQuery] = useState('');
  const [request, setRequest] = useState({ filters: emptyFilters, page: 1 });
  const [result, setResult] = useState<{
    request: typeof request;
    data?: PaginatedResponse<Employee>;
    error?: string;
  }>();
  const [editor, setEditor] = useState<{ employee: Employee | null } | null>(
    null,
  );
  const [confirmation, setConfirmation] = useState<Employee | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!confirmation || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [confirmation]);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');
  const [success, setSuccess] = useState('');

  const loadError = useCallback(
    (error: unknown) => {
      const code = apiErrorCode(error);
      const message = describeApiError(error);
      if (
        code === 'UNAUTHORIZED' ||
        code === 'ACCOUNT_LOCKED' ||
        code === 'FORBIDDEN'
      ) {
        endSession(message);
      }
      return message;
    },
    [endSession],
  );

  useEffect(() => {
    const controller = new AbortController();
    void listEmployees(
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
          setResult({ request, error: loadError(error) });
      },
    );
    return () => controller.abort();
  }, [token, request, loadError]);

  const appliedQuery = request.filters.q;
  useEffect(() => {
    const term = query.trim();
    if (term === appliedQuery) return;
    const timer = window.setTimeout(() => {
      setRequest((previous) => ({
        filters: { ...previous.filters, q: term },
        page: 1,
      }));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [query, appliedQuery]);

  const current = result?.request === request ? result : undefined;
  const list = current?.data;
  const pageCount = Math.max(
    1,
    Math.ceil((list?.meta.total ?? 0) / (list?.meta.limit ?? 20)),
  );

  const { filters } = request;
  const hasFilters = Boolean(query || filters.role || filters.status);

  function openEditor(employee: Employee | null) {
    setConfirmation(null);
    setEditor({ employee });
    setActionError('');
    setSuccess('');
  }

  function confirmStatus(employee: Employee) {
    setEditor(null);
    setConfirmation(employee);
    setActionError('');
    setSuccess('');
  }

  async function performAction(
    action: () => Promise<Employee>,
    message: string,
    resetPage = false,
  ) {
    if (saving) return false;
    setActionError('');
    setSaving(true);
    try {
      const updated = await action();
      if (updated.id === user?.id) {
        if (updated.status === 'LOCKED')
          endSession('Tài khoản của bạn đã bị khóa.');
        else if (updated.role !== user.role)
          endSession('Vai trò của bạn đã thay đổi. Vui lòng đăng nhập lại.');
        else updateUser(updated);
      }
      setEditor(null);
      setConfirmation(null);
      setSuccess(message);
      setRequest((previous) => ({
        ...previous,
        page: resetPage ? 1 : previous.page,
      }));
      return true;
    } catch (error) {
      setActionError(loadError(error));
      return false;
    } finally {
      setSaving(false);
    }
  }

  function saveEmployee(profile: EmployeeProfile, password: string) {
    if (!profile.fullName || !profile.username) {
      setActionError('Vui lòng nhập họ tên và tên đăng nhập.');
      return Promise.resolve(false);
    }
    const employee = editor?.employee;
    if (!employee || password) {
      if (
        [...password].length < 8 ||
        new TextEncoder().encode(password).length > 72
      ) {
        setActionError('Mật khẩu cần ít nhất 8 ký tự và tối đa 72 byte UTF-8.');
        return Promise.resolve(false);
      }
    }
    if (!employee) {
      return performAction(
        () => createEmployee(token, { ...profile, password }),
        'Đã tạo tài khoản nhân viên.',
        true,
      );
    }
    const changes: Partial<NewEmployee> = {};
    if (password) changes.password = password;
    if (profile.fullName !== employee.fullName)
      changes.fullName = profile.fullName;
    if (profile.username !== employee.username)
      changes.username = profile.username;
    if (profile.role !== employee.role) changes.role = profile.role;
    if (!Object.keys(changes).length) {
      setActionError('Hãy cập nhật ít nhất một thông tin trước khi lưu.');
      return Promise.resolve(false);
    }
    return performAction(
      () => updateEmployee(token, employee.id, changes),
      'Đã lưu thông tin tài khoản.',
    );
  }

  const locking = confirmation?.status === 'ACTIVE';
  const statusAction = locking ? 'Khóa tài khoản' : 'Mở khóa tài khoản';

  return (
    <section className="grid w-full gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
            Quản lý nhân viên
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Tạo tài khoản, phân quyền và quản lý truy cập.
          </p>
        </div>
        <button
          className="button-primary"
          onClick={() => openEditor(null)}
          hidden={Boolean(editor)}
          disabled={saving}
        >
          <span aria-hidden="true" className="mr-2 text-lg leading-none">
            +
          </span>
          Tạo tài khoản
        </button>
      </div>

      {editor && (
        <EmployeeForm
          key={editor.employee?.id ?? 'new'}
          employee={editor.employee}
          pending={saving}
          error={actionError}
          onSave={saveEmployee}
          onClose={() => setEditor(null)}
        />
      )}
      {confirmation && (
        <dialog
          ref={dialogRef}
          onCancel={(event) => {
            event.preventDefault();
            if (!saving) setConfirmation(null);
          }}
          aria-describedby="status-description"
          aria-labelledby="status-confirmation"
          className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl backdrop:bg-black/40"
        >
          <div className="flex items-center gap-3">
            <span
              className={`grid size-10 shrink-0 place-items-center rounded-xl ${locking ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'}`}
            >
              <svg
                aria-hidden="true"
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              >
                <rect x="5" y="10" width="14" height="11" rx="3" />
                <path
                  d={
                    locking
                      ? 'M8 10V7a4 4 0 0 1 8 0v3'
                      : 'M8 10V7a4 4 0 0 1 7.7-1.5'
                  }
                />
                <path d="M12 14v3" />
              </svg>
            </span>
            <h2
              id="status-confirmation"
              className="break-all text-lg font-semibold"
            >
              {statusAction} @{confirmation.username}?
            </h2>
          </div>
          <p
            id="status-description"
            className="mt-4 text-sm leading-relaxed text-stone-600"
          >
            {locking
              ? 'Nhân viên sẽ tạm ngừng truy cập hệ thống. Quản lý có thể mở khóa bất cứ lúc nào trong danh sách nhân viên.'
              : 'Nhân viên sẽ có thể đăng nhập lại bằng mật khẩu hiện tại.'}
          </p>
          {confirmation.id === user?.id && (
            <p className="mt-2 text-sm">Đây là tài khoản bạn đang đăng nhập.</p>
          )}
          {actionError && (
            <p role="alert" className="feedback-error mt-3">
              {actionError}
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2 border-t border-stone-100 pt-4">
            <button
              className="button-secondary"
              disabled={saving}
              autoFocus
              onClick={() => setConfirmation(null)}
            >
              Hủy
            </button>
            <button
              className="button-primary"
              disabled={saving}
              onClick={() => {
                const status = locking ? 'LOCKED' : 'ACTIVE';
                void performAction(
                  () => setEmployeeStatus(token, confirmation.id, status),
                  status === 'LOCKED'
                    ? 'Đã khóa tài khoản.'
                    : 'Đã mở khóa tài khoản.',
                );
              }}
            >
              {saving ? 'Đang lưu…' : statusAction}
            </button>
          </div>
        </dialog>
      )}
      {success && (
        <p
          className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          role="status"
        >
          {success}
        </p>
      )}

      <div
        hidden={Boolean(editor)}
        className="min-w-0 rounded-2xl border border-stone-200 bg-white shadow-sm"
      >
        <div
          role="group"
          aria-label="Bộ lọc tài khoản"
          className="grid grid-cols-2 items-end gap-3 border-b border-stone-200 px-4 py-4 sm:px-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
        >
          <label className="field col-span-2 lg:col-span-1">
            Tìm tài khoản
            <input
              type="search"
              value={query}
              maxLength={100}
              placeholder="Họ tên hoặc tên đăng nhập"
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>
          <label className="field">
            Vai trò
            <select
              value={filters.role}
              onChange={(event) => {
                const value = event.target.value;
                const role =
                  value === 'MANAGER' || value === 'STAFF' ? value : '';
                setRequest((previous) => ({
                  filters: { ...previous.filters, q: query.trim(), role },
                  page: 1,
                }));
              }}
            >
              <option value="">Tất cả</option>
              <option value="MANAGER">Quản lý</option>
              <option value="STAFF">Nhân viên</option>
            </select>
          </label>
          <label className="field">
            Trạng thái
            <select
              value={filters.status}
              onChange={(event) => {
                const value = event.target.value;
                const status =
                  value === 'ACTIVE' || value === 'LOCKED' ? value : '';
                setRequest((previous) => ({
                  filters: { ...previous.filters, q: query.trim(), status },
                  page: 1,
                }));
              }}
            >
              <option value="">Tất cả</option>
              <option value="ACTIVE">Đang hoạt động</option>
              <option value="LOCKED">Đã khóa</option>
            </select>
          </label>
          <button
            type="button"
            className="button-quiet col-span-2 justify-self-start lg:col-span-1"
            disabled={!hasFilters}
            onClick={() => {
              setQuery('');
              setRequest({ filters: emptyFilters, page: 1 });
            }}
          >
            Xóa bộ lọc
          </button>
        </div>

        {!current && (
          <p
            role="status"
            className="min-h-32 px-5 py-8 text-sm text-stone-600"
          >
            Đang tải danh sách…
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
              <div role="status" className="px-5 py-10 text-center">
                <p className="font-semibold text-stone-800">
                  Không tìm thấy tài khoản
                </p>
                <p className="mt-1 text-sm text-stone-600">
                  {hasFilters
                    ? 'Thử từ khóa hoặc bộ lọc khác.'
                    : 'Danh sách hiện trống.'}
                </p>
              </div>
            ) : (
              <div className="min-w-0">
                <table
                  className="employee-table w-full text-left text-sm"
                  role="table"
                  aria-label="Danh sách tài khoản"
                >
                  <thead className="bg-stone-50 text-stone-600" role="rowgroup">
                    <tr role="row">
                      <th scope="col" className="px-5 py-3">
                        Tài khoản
                      </th>
                      <th scope="col" className="px-3 py-3">
                        Vai trò
                      </th>
                      <th scope="col" className="px-3 py-3">
                        Trạng thái
                      </th>
                      <th scope="col" className="px-3 py-3">
                        Ngày tạo
                      </th>
                      <th scope="col" className="px-5 py-3 text-right">
                        Thao tác
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100" role="rowgroup">
                    {list.data.map((employee) => (
                      <tr
                        key={employee.id}
                        role="row"
                        className="hover:bg-stone-50/60"
                      >
                        <th
                          scope="row"
                          role="rowheader"
                          className="max-w-[18rem] px-5 py-4 font-medium"
                        >
                          <div className="flex items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="grid size-10 shrink-0 place-items-center rounded-full bg-[#efe5da] font-semibold text-[#593e2c]"
                            >
                              {employee.fullName
                                .split(/\s+/)
                                .slice(0, 2)
                                .map((part) => part.charAt(0))
                                .join('')
                                .toLocaleUpperCase('vi-VN')}
                            </span>
                            <span className="min-w-0 break-words">
                              <span className="font-semibold text-stone-900">
                                {employee.fullName}
                              </span>
                              <span className="mt-0.5 block text-xs font-normal text-stone-600">
                                @{employee.username}
                              </span>
                            </span>
                          </div>
                        </th>
                        <td className="px-3 py-4" role="cell">
                          <span className="mb-1 block text-xs text-stone-600 md:hidden">
                            Vai trò
                          </span>
                          {roleLabels[employee.role]}
                        </td>
                        <td className="px-3 py-4" role="cell">
                          <span className="mb-1 block text-xs text-stone-600 md:hidden">
                            Trạng thái
                          </span>
                          <span
                            className={`inline-block rounded-xl px-1.5 py-1 text-xs font-medium md:rounded-full md:px-2.5 ${employee.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-800' : 'bg-stone-100 text-stone-700'}`}
                          >
                            {statusLabels[employee.status]}
                          </span>
                        </td>
                        <td className="px-3 py-4 text-stone-600" role="cell">
                          <span className="mb-1 block text-xs md:hidden">
                            Ngày tạo
                          </span>
                          <time dateTime={employee.createdAt}>
                            {dateFormat.format(new Date(employee.createdAt))}
                          </time>
                        </td>
                        <td
                          className="employee-actions px-5 py-4 text-right whitespace-nowrap"
                          role="cell"
                        >
                          <button
                            className="button-quiet"
                            aria-label={`Sửa tài khoản ${employee.username}`}
                            onClick={() => openEditor(employee)}
                            disabled={saving}
                          >
                            Sửa
                          </button>
                          <button
                            className="button-quiet"
                            aria-label={`${employee.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'} tài khoản ${employee.username}`}
                            onClick={() => confirmStatus(employee)}
                            disabled={saving}
                          >
                            {employee.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 p-5 text-sm text-stone-600">
              <span>
                {list.meta.total} tài khoản
                {pageCount > 1 && ` · Trang ${request.page}/${pageCount}`}
              </span>
              {(pageCount > 1 || request.page > 1) && (
                <div className="flex gap-2">
                  <button
                    className="button-secondary"
                    disabled={request.page <= 1}
                    onClick={() =>
                      setRequest({
                        ...request,
                        page: Math.min(request.page - 1, pageCount),
                      })
                    }
                  >
                    Trang trước
                  </button>
                  <button
                    className="button-secondary"
                    disabled={request.page >= pageCount}
                    onClick={() =>
                      setRequest({ ...request, page: request.page + 1 })
                    }
                  >
                    Trang sau
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
