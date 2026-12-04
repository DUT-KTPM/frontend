import { useCallback } from 'react';
import { apiErrorCode } from '../../api/client';
import { useOrderError } from '../orders/presentation';
import type { PaymentMethod } from './api';

export const paymentLabels: Record<PaymentMethod, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
};
export const paidAtFormat = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'Asia/Ho_Chi_Minh',
});

export function useBillingError() {
  const describe = useOrderError();
  return useCallback(
    (error: unknown, fallback: string) => {
      switch (apiErrorCode(error)) {
        case 'PAYMENT_AMOUNT_CHANGED':
          return 'Tổng tiền đã thay đổi. Hãy xem lại đơn trước khi xác nhận.';
        case 'ORDER_IS_EMPTY':
          return 'Đơn chưa có món để thanh toán.';
        case 'INVOICE_NOT_FOUND':
          return 'Không tìm thấy hóa đơn.';
        case 'REVENUE_OVERFLOW':
          return 'Tổng doanh thu vượt giới hạn hiển thị của hệ thống.';
        case 'IDEMPOTENCY_KEY_REUSED':
          return 'Mã thanh toán đã được dùng cho thông tin khác. Hãy đối soát đơn.';
        default:
          return describe(error, fallback);
      }
    },
    [describe],
  );
}
