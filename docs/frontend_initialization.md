# CSMS — Frontend Project Initialization

Ngày thực hiện: **28/11/2026**. Repository [DUT-KTPM/frontend](https://github.com/DUT-KTPM/frontend), nhánh main, commit nền `1bc5f1a`. Repo được clone ngang hàng với infrastructure và năm backend, ban đầu chỉ có README.md/.gitignore và working tree sạch. Không tạo nested Git repository.

Tên nguồn tài liệu chính thức là **infrastructure**, theo đính chính trước đó của người dùng. Không tạo thư mục csms-infrastructure. Không sửa mã nguồn hoặc Git HEAD của năm backend, không sửa tài liệu canonical infrastructure trong bước frontend này. Các thay đổi frontend chưa commit/push và đang chờ review.

## Kết quả

- React/TypeScript strict, Vite port 5173 strictPort, React Router declarative, Tailwind qua Vite plugin, Axios instance dùng VITE_API_BASE_URL với mặc định /api.
- Context/provider/useAuth chỉ làm khung anonymous; public login wire types và shared success/error/pagination types theo contract. Không login, token persistence, refresh, bearer interceptor, protected route hoặc phân quyền UI hoàn chỉnh.
- Trang placeholder, layout dùng chung, trang 404 và điều hướng về trang chủ. Không màn hình nghiệp vụ, dashboard, CRUD hoặc thanh toán; không gọi API khi mở placeholder.
- Dockerfile multi-stage Node build → Nginx static server; cấu hình history fallback và 404 cho API/internal/missing assets. Đây là static Nginx của frontend, chưa cấu hình API Gateway/Compose chung.
- AGENTS.md riêng có phạm vi, feature structure, convention, ma trận quyền, JWT/error/loading/form-validation/idempotency rules và Definition of Done. Quy tắc UI không thay thế authorization hoặc Business Rules tại backend.
- 45 file thiết kế canonical được sao chép nguyên trạng trong docs/reference, gồm FR/BR/NFR/Use Cases và năm OpenAPI; thêm SOURCE.md và manifest. Manifest chỉ rõ commit nền cùng trạng thái canonical working tree chưa commit và hash từng file. SQL trong bản sao chỉ là tài liệu, frontend không có driver/database access.

## Phiên bản

Node 24.21.0 LTS, npm 11.19.0, React/React DOM 19.3.1, TypeScript 5.9.3, Vite 8.4.0, React Router 8.5.3, Axios 1.21.1, Tailwind CSS/Vite plugin 4.3.5, ESLint 10.16.0, Prettier 3.10.1. Phiên bản trực tiếp được pin và dependency graph nằm trong package-lock.json. Không thêm test framework, UI/form/state library ngoài yêu cầu.

Tham khảo kỹ thuật chính thức: [Vite](https://vite.dev/guide/), [biến môi trường Vite](https://vite.dev/guide/env-and-mode), [Tailwind với Vite](https://tailwindcss.com/docs/installation/using-vite), [React Router declarative](https://reactrouter.com/start/declarative/installation). Cấu hình dùng Vite plugin của Tailwind hiện hành, không thêm PostCSS/config cũ khi không cần.

## Kiểm tra đã thực hiện

| Kiểm tra                         | Kết quả                                                                                                                            |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| npm install --no-fund --no-audit | PASS, tạo package-lock.json; 203 packages tại lần cài đầu                                                                          |
| npm run typecheck                | PASS                                                                                                                               |
| npm run lint                     | PASS                                                                                                                               |
| npm run format:check             | PASS                                                                                                                               |
| npm run build                    | PASS; tạo HTML, CSS và JavaScript production trong dist/                                                                           |
| npm run dev                      | PASS, Vite chạy tại 127.0.0.1:5173                                                                                                 |
| Trình duyệt development          | PASS: placeholder render, route lạ hiện 404, nút Về trang chủ hoạt động                                                            |
| npm run preview                  | PASS, bản production chạy tại 127.0.0.1:4173                                                                                       |
| Trình duyệt production           | PASS: deep-link hiện route 404 trong SPA, điều hướng về trang chủ render đúng; không có console error/warning trong phiên kiểm tra |
| npm run verify:initialization    | PASS: hash snapshot, năm OpenAPI, lockfile và quét credential trong file Git có thể đưa lên repo                                   |
| Git ignore/scope                 | PASS: .env/key/node_modules/dist không đưa vào source; .env.example/lockfile đọc được; backend giữ nguyên                          |
| Docker build/run                 | Chưa chạy: Docker Engine không khả dụng, không có pipe dockerDesktopLinuxEngine                                                    |

Các kiểm tra trình duyệt dùng browser thực với trang local, không chỉ kiểm tra HTML HTTP. Không cài/chạy unit-test runner ở bước placeholder; không tuyên bố business/auth/API/Gateway integration hoặc container Nginx đã được kiểm thử. Không thực hiện npm audit. Dev/preview chỉ được bật để kiểm tra rồi dừng.

## File đã tạo/chỉnh sửa

README.md và .gitignore có sẵn được cập nhật. Các file dưới đây được tạo mới:

- AGENTS.md; .env.example; .dockerignore; .nvmrc; .node-version; .npmrc.
- package.json; package-lock.json; vite.config.ts; tsconfig.json; tsconfig.app.json; tsconfig.node.json.
- eslint.config.js; .prettierrc.json; .prettierignore.
- index.html; Dockerfile; nginx.conf; public/coffee.svg.
- src/App.tsx; src/main.tsx; src/styles.css; src/vite-env.d.ts.
- src/api/client.ts; src/types/api.ts; src/features/auth/types.ts.
- src/contexts/auth-context.ts; src/contexts/AuthProvider.tsx; src/hooks/useAuth.ts.
- src/layouts/AppLayout.tsx; src/pages/InitializationPage.tsx; src/pages/NotFoundPage.tsx; src/routes/AppRoutes.tsx.
- scripts/verify-initialization.mjs; docs/frontend_initialization.md.
- docs/reference/SOURCE.md; docs/reference/source-manifest.json; 45 bản sao nguyên trạng của canonical AGENTS.md/README.md và toàn bộ docs/ (danh sách chính xác trong trường sha256 của manifest).

Không tạo thư mục feature chưa dùng hoặc class rỗng để lấp template. Các thư mục users/menu/tables/orders/billing, components/assets/utils sẽ tạo khi có chức năng được duyệt.

## Giới hạn và việc còn lại

Không có lỗi bootstrap còn tồn tại sau các kiểm tra trên. Docker Engine cần chạy trước khi kiểm thử container và nginx.conf thực tế. Gateway/backend business endpoints chưa triển khai trong bước này nên chưa kiểm thử API tích hợp; Vite proxy chỉ trỏ public Gateway localhost:8080. API/internal paths trên static frontend server trả 404 theo cấu hình, không proxy trực tiếp service. VITE_API_BASE_URL là public build-time configuration; thay đổi giá trị cần rebuild, không dùng để chứa secret.

Chưa kiểm thử viewport mobile riêng, form nghiệp vụ, role guards hoặc JWT handling hoàn chỉnh. Những phần này thuộc các bước tiếp theo; không thêm thư viện/chức năng ngoài scope để mô phỏng hoàn tất. Không tự động commit hoặc push; chờ người dùng review.
