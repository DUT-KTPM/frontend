import { useCallback } from 'react';
import { apiErrorCode, describeApiError } from '../../api/client';
import { useAuth } from '../../hooks/useAuth';
import type { OrderStatus } from './api';

export const orderStatusLabels: Record<OrderStatus, string> = {
  OPEN: 'Đang mở',
  PAID: 'Đã thanh toán',
  CANCELLED: 'Đã hủy',
};

export const money = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
});
export const dateTime = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
});
export const maxQuantity = 2_147_483_647;

export function parseQuantity(value: string) {
  const quantity = Number(value);
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= maxQuantity
    ? quantity
    : null;
}

export function useOrderError() {
  const { endSession } = useAuth();
  return useCallback(
    (error: unknown, fallback: string) => {
      switch (apiErrorCode(error)) {
        case 'UNAUTHORIZED':
        case 'ACCOUNT_LOCKED': {
          const message = describeApiError(error);
          endSession(message);
          return message;
        }
        case 'FORBIDDEN':
          return 'Tài khoản của bạn không có quyền thực hiện thao tác này.';
        case 'TABLE_INACTIVE':
          return 'Bàn đã ngừng phục vụ.';
        case 'TABLE_OCCUPIED':
          return 'Bàn đã có khách. Hãy mở đơn hiện tại của bàn.';
        case 'TABLE_NOT_FOUND':
          return 'Không tìm thấy bàn này.';
        case 'ORDER_NOT_FOUND':
          return 'Không tìm thấy đơn này.';
        case 'ORDER_ITEM_NOT_FOUND':
          return 'Món này không còn trong đơn.';
        case 'CHECKOUT_IN_PROGRESS':
          return 'Đơn đang được thanh toán.';
        case 'ORDER_ALREADY_PAID':
          return 'Đơn đã được thanh toán.';
        case 'ORDER_ALREADY_CANCELLED':
          return 'Đơn đã được hủy.';
        case 'PRODUCT_NOT_FOUND':
        case 'PRODUCT_UNAVAILABLE':
          return 'Món này hiện không bán.';
        case 'PRODUCT_PRICE_CHANGED':
          return 'Giá món đã thay đổi. Dùng “Thêm món” để ghi thêm phần gọi với giá mới.';
        case 'VERSION_CONFLICT':
          return 'Đơn đã thay đổi. Hãy kiểm tra dữ liệu mới trước khi thao tác lại.';
        case 'IDEMPOTENCY_KEY_REUSED':
          return 'Mã tạo đơn đã được dùng cho một yêu cầu khác.';
        case 'VALIDATION_ERROR':
          return describeApiError(error);
        default:
          return fallback;
      }
    },
    [endSession],
  );
}
