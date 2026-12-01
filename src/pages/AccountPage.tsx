import { useEffect, useState } from 'react';
import { Navigate } from 'react-router';
import { apiErrorCode, describeApiError } from '../api/client';
import {
  readOwnProfile,
  roleLabels,
  statusLabels,
} from '../features/users/api';
import type { Employee } from '../features/users/api';
import { useAuth } from '../hooks/useAuth';

const profileDateFormat = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function AccountPage() {
  const { user, accessToken } = useAuth();
  if (!user || !accessToken) return <Navigate to="/login" replace />;
  return <AccountProfile key={user.id} token={accessToken} />;
}

function AccountProfile({ token }: { token: string }) {
  const { endSession, updateUser } = useAuth();
  const [profile, setProfile] = useState<Employee | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    void readOwnProfile(token, controller.signal).then(
      (profile) => {
        if (controller.signal.aborted) return;
        updateUser(profile);
        setProfile(profile);
      },
      (error: unknown) => {
        if (controller.signal.aborted) return;
        const code = apiErrorCode(error);
        const message = describeApiError(error);
        if (code === 'UNAUTHORIZED' || code === 'ACCOUNT_LOCKED') {
          endSession(message);
          return;
        }
        setError(message);
      },
    );
    return () => controller.abort();
  }, [token, attempt, endSession, updateUser]);

  return (
    <section className="grid w-full max-w-2xl gap-5">
      <h1 className="text-3xl font-semibold tracking-tight text-stone-950 sm:text-4xl">
        Tài khoản của tôi
      </h1>
      {error ? (
        <div className="grid justify-items-start gap-3 rounded-2xl border border-stone-200 bg-white p-5">
          <p className="feedback-error" role="alert">
            {error}
          </p>
          <button
            type="button"
            className="button-secondary"
            onClick={() => {
              setError('');
              setAttempt((previous) => previous + 1);
            }}
          >
            Thử lại
          </button>
        </div>
      ) : profile ? (
        <ProfileCard profile={profile} />
      ) : (
        <p
          className="rounded-2xl border border-stone-200 bg-white p-5 text-sm text-stone-600"
          role="status"
        >
          Đang tải thông tin tài khoản…
        </p>
      )}
    </section>
  );
}

function ProfileCard({ profile }: { profile: Employee }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-[#efe5da] px-5 py-6 sm:px-7">
        <div className="min-w-0">
          <p className="text-sm text-stone-700">Họ và tên</p>
          <p className="mt-1 break-words text-xl font-semibold text-stone-950">
            {profile.fullName}
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-800">
          {statusLabels[profile.status]}
        </span>
      </div>
      <dl className="grid gap-5 px-5 py-6 text-sm sm:grid-cols-2 sm:px-7">
        <div>
          <dt className="text-stone-600">Tên đăng nhập</dt>
          <dd className="mt-1 font-medium break-all">{profile.username}</dd>
        </div>
        <div>
          <dt className="text-stone-600">Vai trò</dt>
          <dd className="mt-1 font-medium">{roleLabels[profile.role]}</dd>
        </div>
        <div>
          <dt className="text-stone-600">Ngày tạo tài khoản</dt>
          <dd className="mt-1 font-medium">
            <time dateTime={profile.createdAt}>
              {profileDateFormat.format(new Date(profile.createdAt))}
            </time>
          </dd>
        </div>
        <div>
          <dt className="text-stone-600">Cập nhật lần cuối</dt>
          <dd className="mt-1 font-medium">
            <time dateTime={profile.updatedAt}>
              {profileDateFormat.format(new Date(profile.updatedAt))}
            </time>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-stone-600">Mã nhân viên</dt>
          <dd className="mt-1 font-medium break-all">{profile.id}</dd>
        </div>
      </dl>
    </div>
  );
}
