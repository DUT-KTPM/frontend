import { useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate } from 'react-router';
import { describeApiError } from '../api/client';
import { useAuth } from '../hooks/useAuth';

export function LoginPage() {
  const { user, notice, login } = useAuth();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  if (user)
    return (
      <Navigate to={user.role === 'MANAGER' ? '/users' : '/account'} replace />
    );

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const username = String(fields.get('username')).trim();
    if (!username) {
      setError('Vui lòng nhập tên đăng nhập.');
      return;
    }
    setPending(true);
    setError('');
    try {
      await login({ username, password: String(fields.get('password')) });
    } catch (error) {
      const password = form.elements.namedItem('password');
      if (password instanceof HTMLInputElement) password.value = '';
      setError(describeApiError(error));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm md:grid-cols-2">
      <div className="flex flex-col justify-between gap-8 bg-[#35251d] p-8 text-white sm:p-12">
        <img
          src="/coffee.svg"
          alt=""
          className="size-12 rounded-xl ring-1 ring-white/30"
        />
        <div>
          <p className="font-serif text-3xl leading-tight sm:text-4xl">
            Quản lý quán cà phê
          </p>
          <p className="mt-4 max-w-xs text-sm leading-6 text-stone-300">
            Dành cho quản lý và nhân viên.
          </p>
        </div>
      </div>
      <div className="p-8 sm:p-12">
        <h1 className="text-3xl font-semibold tracking-tight">Đăng nhập</h1>
        <p className="mt-2 mb-6 text-sm text-stone-600">
          Dùng tài khoản do quản lý cấp.
        </p>
        <form onSubmit={submit} className="grid gap-4">
          <label className="field">
            Tên đăng nhập
            <input
              name="username"
              autoComplete="username"
              required
              maxLength={50}
            />
          </label>
          <label className="field">
            Mật khẩu
            <input
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          {error ? (
            <p role="alert" className="feedback-error">
              {error}
            </p>
          ) : (
            notice && (
              <p role="status" className="text-sm text-stone-600">
                {notice}
              </p>
            )
          )}
          <button
            type="submit"
            className="button-primary mt-2"
            disabled={pending}
          >
            {pending ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </section>
  );
}
