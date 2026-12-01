import { useEffect, useRef } from 'react';
import type { FormEvent } from 'react';
import type { Employee, EmployeeProfile } from './api';
import { roleLabels } from './api';

interface EmployeeFormProps {
  employee: Employee | null;
  pending: boolean;
  error: string;
  onClose: () => void;
  onSave: (profile: EmployeeProfile, password: string) => Promise<boolean>;
}

export function EmployeeForm({
  employee,
  pending,
  error,
  onClose,
  onSave,
}: EmployeeFormProps) {
  const nameInput = useRef<HTMLInputElement>(null);
  useEffect(() => nameInput.current?.focus(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const password = String(fields.get('password') ?? '');
    const successful = await onSave(
      {
        fullName: String(fields.get('fullName')).trim(),
        username: String(fields.get('username')).trim(),
        role: fields.get('role') === 'MANAGER' ? 'MANAGER' : 'STAFF',
      },
      password,
    );
    const passwordInput = form.elements.namedItem('password');
    if (!successful && passwordInput instanceof HTMLInputElement)
      passwordInput.value = '';
  }

  return (
    <section
      aria-labelledby="employee-form-title"
      className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
    >
      <h2 id="employee-form-title" className="text-lg font-semibold">
        {employee ? 'Sửa tài khoản' : 'Tạo tài khoản nhân viên'}
      </h2>
      {employee && (
        <p className="mt-1 text-xs break-all text-stone-600">
          Mã nhân viên <span className="font-medium">{employee.id}</span>
        </p>
      )}
      <form onSubmit={submit} className="mt-4 grid gap-4">
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <label className="field">
            Họ và tên
            <input
              ref={nameInput}
              name="fullName"
              defaultValue={employee?.fullName}
              autoComplete="off"
              required
              maxLength={100}
            />
          </label>
          <label className="field">
            Tên đăng nhập
            <input
              name="username"
              defaultValue={employee?.username}
              autoComplete="off"
              required
              maxLength={50}
            />
          </label>
          <label className="field">
            Vai trò
            <select name="role" defaultValue={employee?.role ?? 'STAFF'}>
              <option value="STAFF">{roleLabels.STAFF}</option>
              <option value="MANAGER">{roleLabels.MANAGER}</option>
            </select>
          </label>
          <label className="field">
            {employee ? 'Mật khẩu mới' : 'Mật khẩu'}
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required={!employee}
              minLength={8}
              aria-describedby="password-rule"
            />
            <span id="password-rule" className="font-normal text-stone-600">
              {employee && 'Để trống để giữ mật khẩu hiện tại. '}Ít nhất 8 ký
              tự, tối đa 72 byte UTF-8.
            </span>
          </label>
        </div>
        {error && (
          <p role="alert" className="feedback-error">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="button-primary" disabled={pending}>
            {pending
              ? 'Đang lưu…'
              : employee
                ? 'Lưu thay đổi'
                : 'Tạo tài khoản'}
          </button>
          <button
            type="button"
            className="button-secondary"
            onClick={onClose}
            disabled={pending}
          >
            Hủy
          </button>
        </div>
      </form>
    </section>
  );
}
