import { Link, Outlet } from 'react-router';

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-stone-50 text-stone-800">
      <header className="border-b border-stone-200 bg-white/80">
        <div className="mx-auto flex max-w-6xl items-center px-6 py-5 sm:px-10">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-800"
            aria-label="CSMS — Trang chủ"
          >
            <img src="/coffee.svg" alt="" className="size-10" />
            <span className="text-lg font-semibold tracking-tight">
              CSMS
              <span className="ml-3 border-l border-stone-300 pl-3 text-sm font-normal text-stone-500">
                Coffee Shop Management
              </span>
            </span>
          </Link>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-6 py-16 sm:px-10">
        <Outlet />
      </main>
      <footer className="mx-auto w-full max-w-6xl px-6 py-6 text-xs text-stone-500 sm:px-10">
        CSMS · Project Initialization
      </footer>
    </div>
  );
}
