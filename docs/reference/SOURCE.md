# Canonical design snapshot

Nguồn chính thức: [DUT-KTPM/infrastructure](https://github.com/DUT-KTPM/infrastructure), thư mục local [../../../infrastructure](../../../infrastructure/README.md). Tên csms-infrastructure trong yêu cầu đã được người dùng đính chính trước đó; không tạo clone khác với tên này.

Bản sao giữ cấu trúc root AGENTS.md, README.md và docs/ để các liên kết tương đối đọc được độc lập. Bao gồm toàn bộ FR/BR/NFR, Use Cases, thiết kế liên quan và năm OpenAPI. Frontend chỉ được dùng public API; việc có mô tả internal API trong tài liệu không cho phép gọi chúng từ browser. SQL tham chiếu không phải migration frontend và không được thực thi từ repo này.

[source-manifest.json](source-manifest.json) ghi commit nền, trạng thái canonical working tree chưa commit và SHA-256 từng file sao chép. Không gán các thay đổi chưa commit cho một commit đã công bố. `npm run verify:initialization` kiểm tra hash của các bản sao.

Các báo cáo initialization cũ trong snapshot mô tả giai đoạn backend và frontend khi đó chưa khởi tạo. Phạm vi frontend hiện tại theo [AGENTS.md của repo](../../AGENTS.md), README và yêu cầu mới nhất của người dùng; các quy tắc Clean Architecture phân tầng backend không áp đặt cây thư mục backend lên React.

Khi cập nhật: sửa/review nguồn infrastructure trước, phối hợp provider/consumer rồi sao chép lại các file liên quan và tính lại manifest (commit nền, trạng thái working tree, hash và phiên bản contract). Không sửa hợp đồng độc lập trong bản sao. Không import mã nguồn giữa repositories.
