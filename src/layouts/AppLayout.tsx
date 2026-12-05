import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth';

export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-[#f8f6f2] text-stone-800">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-4 sm:flex sm:px-8">
          <Link
            to={
              user?.role === 'MANAGER' ? '/users' : user ? '/account' : '/login'
            }
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-800"
            aria-label="CSMS — Trang chủ"
          >
            <img src="/coffee.svg" alt="" className="size-10" />
            <span className="text-lg font-semibold tracking-tight">
              CSMS
              <span className="ml-3 hidden border-l border-stone-300 pl-3 text-sm font-normal text-stone-600 lg:inline">
                Quản lý quán cà phê
              </span>
            </span>
          </Link>
          {user && (
            <nav
              aria-label="Điều hướng chính"
              className="col-span-2 row-start-2 flex flex-wrap items-center gap-2 sm:ml-auto"
            >
              {user.role === 'MANAGER' && (
                <NavLink className="button-quiet" to="/users">
                  Quản lý nhân viên
                </NavLink>
              )}
              <NavLink className="button-quiet" to="/orders">
                Đơn hàng
              </NavLink>
              <NavLink className="button-quiet" to="/products">
                Thực đơn
              </NavLink>
              <NavLink className="button-quiet" to="/tables">
                Bàn
              </NavLink>
              {user.role === 'MANAGER' && (
                <>
                  <NavLink className="button-quiet" to="/billing/invoices">
                    Hóa đơn
                  </NavLink>
                  <NavLink className="button-quiet" to="/billing/revenue">
                    Doanh thu
                  </NavLink>
                </>
              )}
              <NavLink className="button-quiet" to="/account">
                Tài khoản của tôi
              </NavLink>
            </nav>
          )}
          {user && (
            <button
              type="button"
              onClick={logout}
              className="button-secondary col-start-2 row-start-1"
            >
              Đăng xuất
            </button>
          )}
        </div>
      </header>
      <main
        className={`mx-auto flex w-full max-w-6xl flex-1 px-4 py-8 sm:px-8 sm:py-12 ${pathname === '/login' ? 'items-center' : 'items-start'}`}
      >
        <Outlet />
      </main>
    </div>
  );
}
