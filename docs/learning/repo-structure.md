# Cấu trúc repo Scorns: cái gì nằm ở đâu

Quy tắc nhớ nhanh: **`apps/` = ứng dụng chạy được, `packages/` = code dùng chung giữa các ứng dụng**.
Code của bạn nằm trong `src/` của từng app.

```
scorns/
├── apps/
│   ├── web/         FE (Next.js)
│   ├── api/         BE (Hono + Socket.io)
│   └── mobile/      FE mobile (Expo), làm ở giai đoạn M
├── packages/        code dùng chung (xem bên dưới)
├── docs/            tài liệu
├── tests/           E2E và tải (chưa tới lượt)
└── scripts/         script phụ
```

## FE: `apps/web/src/`

| Thư mục | Chứa gì | Tương đương trong hình mẫu |
|---|---|---|
| `app/` | Các trang và layout. Tên thư mục chính là đường dẫn (`app/admin/page.tsx` = `/admin`). Next.js bắt buộc dùng tên này. | `pages/` |
| `components/ui/` | Khối giao diện nhỏ dùng lại (Button, Card, Badge, từ shadcn/ui) | `ui/` |
| `components/auth/` | Form đăng nhập, hồ sơ | `components/` |
| `components/layout/` | Phần khung: công tắc ngôn ngữ, sáng/tối, liên kết tài khoản | `layout/` |
| `components/dev/` | Công cụ xem thử tạm thời (sẽ xóa khi có giao diện thật) | |
| `providers/` | Nơi giữ trạng thái toàn cục: ngôn ngữ (`LocaleProvider`), TanStack Query | `context/` |
| `services/` | Gọi API và đăng nhập (`auth-client.ts`, `me.ts`) | `services/`, `api/` |
| `utils/` | Hàm tiện ích: `cn`, cookie ngôn ngữ, theme, font, demo mode | `utils/` |
| `i18n/` | Cấu hình đa ngôn ngữ phía server (next-intl) | |
| `styles/` | `globals.css` (Tailwind và token màu) | `assets/` |
| `hooks/` | Hook dùng lại. Hiện chưa có, sẽ thêm khi cần | `hooks/` |

Không có `redux/`: dự án dùng TanStack Query (dữ liệu từ API) và React Context (ngôn ngữ), nên thêm Redux là thừa.

File cấu hình trong `apps/web/`: `next.config.ts` (proxy `/api` sang BE), `postcss.config.mjs` (Tailwind),
`components.json` (cấu hình shadcn/ui), `tsconfig.json` (đường dẫn `@/` = `src/`), `package.json`.

## BE: `apps/api/src/`

Một request đi qua các tầng theo thứ tự:
**middleware (kiểm quyền) → route (nằm ở `packages/shared`) → service (xử lý) → repository (truy vấn DB)**.

| Thư mục | Chứa gì |
|---|---|
| `config/` | Đọc biến môi trường (`env.ts`), kết nối database (`database.ts`), nối Better Auth (`auth.ts`) |
| `middleware/` | Chạy trước khi vào xử lý: `require-role` (kiểm vai trò), `current-user` (lấy người đang đăng nhập), `otp-guard` (giới hạn OTP) |
| `services/` | Logic xử lý: `auth-service`, `catalog-service`... Tầng quan trọng nhất |
| `repositories/` | Chỉ nói chuyện với database (Prisma): `catalog-repository` |
| `adapters/` | Nối ra dịch vụ ngoài: gửi OTP qua Telegram hoặc hộp thư dev. Sau này: Cloudinary, SePay, LLM |
| `realtime/` | Máy chủ Socket.io |
| `jobs/` | Tác vụ chạy nền (hiện trống) |
| `utils/` | Logger, lỗi chuẩn `AppError` |
| `app.ts` | Lắp ráp ứng dụng Hono (log, CORS, lỗi, route, tài liệu `/docs`) |
| `server.ts` | Điểm khởi động: mở cổng 4000 |

Lưu ý: định nghĩa **route và schema Zod** nằm ở `packages/shared/src/api.ts`, không ở `apps/api`. Đó là quyết định
ADR-0008, để web và mobile dùng chung kiểu dữ liệu mà không kéo theo code server. Vì vậy chưa có thư mục `routes/`
và `controllers/` trong `apps/api`.

File cấu hình: `tsup.config.ts` (đóng gói để deploy), `scripts/` (tạo tài khoản nhân viên), `tsconfig.json`, `package.json`.

## Dùng chung: `packages/`

| Gói | Vai trò |
|---|---|
| `shared` | Hợp đồng giữa FE và BE: route, Zod schema, kiểu dữ liệu, sự kiện socket |
| `domain` | Quy tắc nghiệp vụ thuần (tiền, SĐT, vai trò, giới hạn OTP, hồ sơ). Không phụ thuộc framework, dễ test |
| `db` | **Phía BE**: Prisma schema, migration, seed |
| `i18n` | Chữ giao diện `vi.json` và `en.json` |
| `ui-tokens` | Màu, font kiểu vintage, sáng/tối |
| `config` | Cấu hình TypeScript và Biome dùng chung |

## File ở thư mục gốc

| File | Tác dụng |
|---|---|
| `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` | Khai báo monorepo và khóa phiên bản thư viện |
| `turbo.json` | Turborepo chạy build, lint, test song song và nhớ kết quả |
| `biome.json` | Định dạng và kiểm tra code |
| `.env.example` | Danh sách tên biến môi trường (không có giá trị thật). File `.env` thật không lên git |
| `.nvmrc` | Phiên bản Node |
| `.gitattributes` | Quy tắc xuống dòng |
| `render.yaml` | Cấu hình deploy API lên Render |
| `.github/workflows/` | CI/CD trên GitHub Actions |
| `README.md` | Giới thiệu dự án |
| `scripts/` | `diagrams-page.mjs` dựng trang xem sơ đồ, `smoke.mjs` kiểm tra nhanh bản deploy |

## Tài liệu: `docs/`

`plan.md` (kế hoạch và danh sách bước), `accounts.md` (các tài khoản dịch vụ, hạn mức free), `deployment.md` (cách deploy),
`adr/` (các quyết định kiến trúc), `diagrams/` (sơ đồ, thư mục `drawio/` là file mở bằng draw.io),
`learning/` (tài liệu học), `testing/` (kịch bản test).
