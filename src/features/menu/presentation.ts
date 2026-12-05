import { apiErrorCode } from '../../api/client';

export const categoryLabels = {
  DRINK: 'Nước',
  CAKE: 'Bánh ngọt',
  SNACK: 'Ăn vặt',
};
export const productStatusLabels = {
  AVAILABLE: 'Đang bán',
  UNAVAILABLE: 'Ngừng bán',
};
export const formatProductPrice = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
}).format;
export const formatProductDate = new Intl.DateTimeFormat('vi-VN', {
  dateStyle: 'medium',
  timeStyle: 'short',
}).format;

export function describeMenuError(error: unknown) {
  switch (apiErrorCode(error)) {
    case 'UNAUTHORIZED':
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.';
    case 'ACCOUNT_LOCKED':
      return 'Tài khoản đã bị khóa. Hãy liên hệ quản lý.';
    case 'FORBIDDEN':
      return 'Quyền truy cập thực đơn đã thay đổi. Vui lòng đăng nhập lại.';
    case 'PRODUCT_NOT_FOUND':
      return 'Không tìm thấy sản phẩm. Sản phẩm có thể không còn tồn tại.';
    case 'VALIDATION_ERROR':
      return 'Thông tin sản phẩm chưa hợp lệ. Hãy kiểm tra các trường đã nhập.';
    case 'DEPENDENCY_UNAVAILABLE':
      return 'Dịch vụ đang tạm thời không khả dụng. Vui lòng thử lại sau.';
    case 'INTERNAL_SERVER_ERROR':
      return 'Hệ thống chưa thể xử lý yêu cầu. Vui lòng thử lại sau.';
    default:
      return 'Không thể kết nối thực đơn. Hãy kiểm tra kết nối và thử lại.';
  }
}
