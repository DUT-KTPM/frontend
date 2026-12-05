import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from '../layouts/AppLayout';
import { AccountPage } from '../pages/AccountPage';
import { BillingReportsPage } from '../pages/BillingReportsPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { TablesPage } from '../pages/TablesPage';
import { EmployeesPage } from '../pages/EmployeesPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { OrderDetailPage } from '../pages/OrderDetailPage';
import { OrdersPage } from '../pages/OrdersPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProductDetailPage } from '../pages/ProductDetailPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/login" replace />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="account" element={<AccountPage />} />
        <Route path="users" element={<EmployeesPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="products/:productId" element={<ProductDetailPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:orderId" element={<OrderDetailPage />} />
        <Route path="orders/:orderId/checkout" element={<CheckoutPage />} />
        <Route path="tables" element={<TablesPage />} />
        <Route
          path="billing/invoices"
          element={<BillingReportsPage view="invoices" />}
        />
        <Route
          path="billing/invoices/:invoiceId"
          element={<BillingReportsPage view="invoice" />}
        />
        <Route
          path="billing/revenue"
          element={<BillingReportsPage view="revenue" />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
