import type { ComponentProps } from 'react';

export const primaryButton = 'button-primary';
export const secondaryButton = 'button-secondary';

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: ComponentProps<'button'> & { variant?: 'primary' | 'secondary' }) {
  return (
    <button
      {...props}
      type={type}
      className={`${variant === 'primary' ? primaryButton : secondaryButton} ${className}`}
    />
  );
}

export function Card({ className = '', ...props }: ComponentProps<'section'>) {
  return (
    <section
      {...props}
      className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm ${className}`}
    />
  );
}

export function Badge({
  tone,
  children,
}: {
  tone: 'green' | 'amber' | 'gray';
  children: React.ReactNode;
}) {
  const colors = {
    green: 'bg-emerald-100 text-emerald-900',
    amber: 'bg-amber-100 text-amber-900',
    gray: 'bg-stone-100 text-stone-800',
  };
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${colors[tone]}`}
    >
      {children}
    </span>
  );
}

export function Feedback({
  children,
  error = false,
}: {
  children: React.ReactNode;
  error?: boolean;
}) {
  return (
    <p
      role={error ? 'alert' : 'status'}
      className={
        error
          ? 'feedback-error'
          : 'rounded-lg bg-stone-100 px-3 py-2 text-sm text-stone-700'
      }
    >
      {children}
    </p>
  );
}

export function PageHeader({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-[#efe7dc] px-5 py-6 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-[#493226]">
        {title}
      </h1>
      {children}
    </header>
  );
}
