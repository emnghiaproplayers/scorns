# Scorns: Kế hoạch dự án Web + Mobile App

> **Trạng thái:** Đã chốt yêu cầu, **chưa code**. Chỉ bắt đầu code khi chủ dự án ra lệnh.
> **Cập nhật:** 10/12/2026
> **Ngôn ngữ:** Tài liệu này viết tiếng Việt để dễ hiểu. **Toàn bộ code, tên biến, comment, commit, API và tài liệu cho AI agent đều viết tiếng Anh.**

---

## 0. Cách đọc tài liệu này

| Bạn muốn biết… | Đọc mục |
|---|---|
| Dự án làm gì, vì sao | §1, §2 |
| Hệ thống gồm những khối nào | §3, `docs/diagrams/` |
| Dùng công nghệ gì, phiên bản nào | §4 |
| Ai được làm gì | §6 |
| Có những màn hình nào | §7 |
| Lưu dữ liệu gì | §8, `docs/diagrams/05-erd.md` |
| Luật nghiệp vụ (giữ suất, tích điểm, giá vốn…) | §9 |
| Màu sắc, font | §11 |
| Test thế nào | §12, `docs/testing/` |
| **Làm theo thứ tự nào, mỗi bước kiểm tra ra sao** | **§13 (quan trọng nhất)** |
| Cần đăng ký tài khoản gì | §15 |

Mọi diagram nằm trong `docs/diagrams/` dưới dạng Mermaid. GitHub và Antigravity hiển thị trực tiếp, xem mục lục ở `docs/diagrams/README.md`.

---

## 1. Tóm tắt dự án

**Scorns** là tiệm bánh ngọt thủ công (croissant, bánh ngàn lớp, cookies, gourmet popcorn, tiramisu…) đặt **tại Đà Nẵng**. Trong dự án này ta *giả định tiệm đã khai trương*, có **1 chi nhánh**.

**Mục đích thật:** dự án đưa vào CV. Làm **một mình**, trong **4–6 tuần**, vừa làm vừa học công nghệ mới qua vibe coding (Antigravity).

**Ràng buộc cứng**
1. **Mọi dịch vụ đều dùng bản miễn phí.** Thứ gì tốn tiền thì chạy giả lập, nhưng viết theo kiểu *adapter* (cắm–rút) để sau này thay bằng dịch vụ thật chỉ cần thêm 1 file.
2. Code 100% tiếng Anh; giao diện **song ngữ Việt (mặc định) – Anh**.
3. Có cả **Web** (khách + quản trị) và **Mobile App** (Expo, chỉ phần khách). Hai bên dùng chung "bộ não" trong một monorepo.
4. Dữ liệu gắn sẵn `branchId` để mở thêm chi nhánh mà không phải đập đi làm lại.

**5 vấn đề cần giải và tính năng tương ứng**

| # | Vấn đề | Tính năng | Giai đoạn |
|---|---|---|---|
| 1 | Khách không biết khi nào bánh ra lò, còn hay hết | **OvenDrop**: tủ bánh realtime + giữ suất theo mẻ | **MVP** |
| 2 | Thất thoát vì phải hủy bánh cuối ngày | **Túi Mù Cuối Ngày** | Giai đoạn 2 |
| 3 | Hộp quà mix vị dễ đóng sai | **Visual Box Builder** | Giai đoạn 2 |
| 4 | Mang bánh về bị ỉu, hâm sai cách | **QR Hâm nóng chuẩn tiệm** | **MVP** |
| 5 | Giá nguyên liệu biến động, cân sai định lượng | **Cost & Batch Scaler** | **MVP** |
| + | Nhân viên trả lời tin nhắn thủ công | **AI Agent trực quầy** | **MVP** |
| + | Giữ chân khách quen | **Tích điểm & đổi thưởng** | **MVP** |

---

## 2. Các quyết định đã chốt (sau buổi phỏng vấn)

| Chủ đề | Quyết định | Lý do ngắn gọn |
|---|---|---|
| Quy mô | 1 tiệm ở Đà Nẵng, có sẵn `branchId` | Gọn, vẫn thể hiện tư duy mở rộng |
| Web + App | Next.js làm đủ; Expo chỉ làm màn hình khách; dùng chung code qua monorepo | Vừa sức 4–6 tuần, đẹp cho CV |
| Backend | Node API riêng (Hono + Socket.io) trên Render | Web và App gọi chung; Vercel không giữ được WebSocket |
| Database | **PostgreSQL (Neon) + Prisma** | Postgres là DB được dùng nhiều nhất hiện nay (Stack Overflow 2025) |
| Đăng nhập | Better Auth: Gmail (Google) + SĐT/OTP; nhân viên dùng email + mật khẩu do Quản trị viên tạo | Miễn phí, dữ liệu nằm trong DB của mình |
| Khách vãng lai | Tên + SĐT + OTP là đặt được, không tích điểm | Giảm ma sát |
| OTP | Giả lập (`/dev/otp-inbox` + log) qua adapter | SMS thật luôn tốn tiền |
| Thanh toán | SePay **Test mode** + VietQR, viết theo adapter | Free, có webhook thật để demo |
| Giữ suất OvenDrop | Trả trước 100%, khóa 10 phút chờ thanh toán, giữ đến 30 phút sau giờ ra lò; không đến lấy thì hoàn bằng voucher | Đơn giản, chống giữ ảo |
| Giao hàng | Tiệm tự giao, phí theo 3 vùng bán kính (OpenStreetMap) | Free. Lalamove chưa phục vụ Đà Nẵng; Ahamove sandbox để Giai đoạn 2 |
| AI Agent | Gemini (free) chính + Groq (free) dự phòng, qua Vercel AI SDK | Free, đổi nhà cung cấp AI bằng 1 dòng |
| Agent làm được | Hỏi đáp menu/dị ứng/bảo quản · xem tủ bánh · tra đơn + chuyển nhân viên · giữ suất/tạo đơn hộ (**khách phải bấm xác nhận**) | |
| Tích điểm | 10.000đ = 1 điểm, lưu dạng sổ cái (ledger), hết hạn sau 12 tháng, có hạng Đồng/Bạc/Vàng; đổi voucher, bánh miễn phí, quyền giữ suất sớm | |
| Testing | Vitest + Supertest, Playwright, Maestro, k6; test case ghi vào bảng tính | |
| Ngôn ngữ | Code tiếng Anh; UI song ngữ (mặc định tiếng Việt) | Đà Nẵng có nhiều khách du lịch |
| Công cụ AI | **Antigravity** (đọc `AGENTS.md` + `.agents/rules` + `.agents/skills`); có `CLAUDE.md` dự phòng | |
| Mã nguồn | GitHub (monorepo) | |

Lý do chi tiết của các quyết định lớn được ghi thành ADR (Architecture Decision Record) trong `docs/adr/`. Đây là điểm cộng lớn khi đi phỏng vấn.

---

## 3. Kiến trúc tổng quan (giải thích đơn giản)

Hình dung hệ thống như **một tiệm bánh có 3 cửa và 1 bếp trung tâm**:

- **Cửa 1: Web** (Next.js trên Vercel). Khách đặt bánh, nhân viên và quản trị viên quản lý.
- **Cửa 2: Mobile App** (Expo). Khách xem tủ bánh, giữ suất, nhận thông báo.
- **Cửa 3: Trang QR hâm nóng** (một route siêu nhẹ trong Web). Khách quét mã trên hộp là dùng được, không cần cài gì.
- **Bếp trung tâm: API** (Node + Hono + Socket.io trên Render). Mọi quy tắc nghiệp vụ nằm ở đây: tính tiền, giữ suất, tích điểm, AI agent, nhận webhook thanh toán, đẩy realtime.
- **Kho: PostgreSQL** (Neon). Nơi duy nhất lưu dữ liệu thật.
- **Đối tác bên ngoài:** SePay (báo tiền vào), Gemini/Groq (AI), Cloudinary (ảnh), Expo Push (thông báo), OpenStreetMap (bản đồ).

Xem: `docs/diagrams/01-system-context.md`, `02-container-architecture.md`, `04-deployment.md`.

### 3.1. Nguyên tắc kiến trúc
1. **Logic nghiệp vụ thuần** (tính giá vốn, nhân mẻ, tính điểm, máy trạng thái đơn hàng) đặt trong `packages/domain`, không phụ thuộc framework, nên dễ unit test.
2. **Hợp đồng dùng chung** (Zod schema, kiểu dữ liệu, tên sự kiện realtime) đặt trong `packages/shared`. Web, App và API cùng import, sửa 1 chỗ là 3 nơi cùng báo lỗi nếu lệch.
3. **Adapter cho mọi thứ bên ngoài:** `PaymentProvider`, `OtpSender`, `LlmProvider`, `PushSender`, `DeliveryProvider`. Bản demo dùng adapter free/giả lập.
4. **Một nguồn sự thật cho tồn kho:** bảng `BakeBatch`. Mọi lần giữ hay bán đều trừ bằng **một câu UPDATE có điều kiện (atomic)** nên không bao giờ bán lố, kể cả khi 200 người cùng bấm.
5. **Webhook idempotent:** cùng một giao dịch gửi 2 lần thì chỉ xử lý 1 lần.

### 3.2. Bốn "bẫy" cần biết trước (đã có cách xử lý)

| Bẫy | Vì sao xảy ra | Cách xử lý trong dự án |
|---|---|---|
| **Cookie đăng nhập bị chặn** khi Web (vercel.app) gọi API (onrender.com) | Hai domain khác nhau, trình duyệt chặn cookie bên thứ ba | Next.js dùng **rewrites** chuyển `/api/*` sang Render, nên cookie trở thành "cùng nhà". Socket.io thì kết nối thẳng tới Render bằng **token ngắn hạn** (lấy từ `/api/realtime/token`). App mobile gửi token qua header. |
| **Render free ngủ** sau 15 phút không có request, khởi động lại mất khoảng 1 phút | Chính sách gói miễn phí | Chấp nhận cho demo. Trước khi demo, mở `/health` để "đánh thức". SePay tự gửi lại webhook nếu lần đầu chưa có phản hồi. |
| **Cron trong server không chạy khi server đang ngủ** | Server ngủ thì `setInterval`/`node-cron` cũng dừng | (a) Hết hạn kiểu "lười": mỗi lần đọc hoặc ghi đơn thì kiểm tra `holdExpiresAt`. (b) GitHub Actions chạy lịch (~5 phút/lần) gọi `POST /internal/jobs/sweep` có khóa bí mật. |
| **Push trên iPhone cần Apple Developer (99 USD/năm)**; phát hành lên store cũng tốn phí | Chính sách Apple/Google | Test push trên **Android** (free). iOS chạy bằng Expo Go, không có push. Phát hành bản demo dạng **file APK** (EAS internal distribution hoặc GitHub Release). |

---

## 4. Tech stack (tham chiếu tháng 12/2026)

> Quy tắc cho AI agent: **luôn đọc phiên bản trong `package.json`**. Không tự nâng phiên bản lớn (major) nếu chưa có ADR.

| Tầng | Công nghệ | Phiên bản tham chiếu | Vai trò / vì sao chọn |
|---|---|---|---|
| Monorepo | **pnpm workspaces + Turborepo** | mới nhất | Một repo, nhiều app; build và test có cache, chỉ chạy lại phần thay đổi |
| Ngôn ngữ | **TypeScript** (strict) | 5.x | Bắt lỗi trước khi chạy; AI viết code chuẩn hơn |
| Lint/format | **Biome** | mới nhất | Một công cụ thay cả ESLint lẫn Prettier, rất nhanh |
| Web | **Next.js** (App Router) | 16.x (16.5 ra 02/12/2026) | Bạn đã quen; SSR tốt cho SEO menu |
| UI web | **Tailwind CSS v4 + shadcn/ui** + Motion | mới nhất | Copy component về dùng, tự chỉnh màu vintage |
| i18n web | **next-intl** | mới nhất | Không có `/vi`, `/en` trong URL; cookie quyết định ngôn ngữ |
| Mobile | **Expo (React Native) + Expo Router** | SDK 58 (10/2026) | App thật; điều hướng theo file giống Next.js |
| UI mobile | **NativeWind** (Tailwind cho React Native) | mới nhất tương thích SDK | Dùng lại tư duy class Tailwind |
| Data fetching | **TanStack Query** | v5 | Dùng chung cho Web và App |
| Form | **React Hook Form + Zod** | mới nhất | Kiểm tra dữ liệu bằng chung schema với API |
| API | **Hono** trên Node (`@hono/node-server`) | 4.x | Nhẹ, nhanh; **RPC client có type** cho Web/App; sinh OpenAPI qua `@hono/zod-openapi` |
| Realtime | **Socket.io** (gắn chung HTTP server với Hono) | 4.x | Rooms, tự kết nối lại, có client cho cả web và React Native |
| ORM | **Prisma** (ghim major 7) | 7.x | Phổ biến nhất ở doanh nghiệp. Prisma 8 vừa ra; giữ 7 vì AI và tài liệu hiểu rõ hơn, Prisma 7 còn được hỗ trợ 18 tháng |
| Database | **PostgreSQL trên Neon** (free) | Postgres 17 | Free: 1 GB/project, tự "ngủ" khi không dùng, có **branch DB** để test |
| Auth | **Better Auth** + plugin `phoneNumber`, `admin` (roles), `@better-auth/expo` | 1.x stable | Free, dữ liệu trong Postgres, hỗ trợ cả Expo |
| Thanh toán | **SePay Test mode** + VietQR (adapter `PaymentProvider`) | – | Giả lập giao dịch, có webhook thật |
| AI | **Vercel AI SDK** (`ai`) + `@ai-sdk/google` (Gemini) + Groq | AI SDK 7 | `ToolLoopAgent`, **tool approvals** (bắt khách xác nhận trước khi giữ suất) |
| Ảnh | **Cloudinary** (free) | – | Render free không lưu được file (ổ đĩa tạm) |
| Bản đồ | **Leaflet + OpenStreetMap**, geocoding Nominatim | – | Free; tính vùng ship theo bán kính |
| Push | **Expo Notifications** | – | Free, gửi cho cả Android và iOS |
| Log | **pino** | – | Log JSON, dễ đọc trên Render |
| Test | **Vitest**, **Supertest**, **Playwright**, **Maestro**, **k6** | mới nhất | Xem §12 |
| CI/CD | **GitHub Actions** → Vercel (web), Render (api), EAS (app) | – | Free cho repo cá nhân |
| Deploy | **Vercel Hobby** (web), **Render Free** (api), **Neon Free** (db) | – | Đều free |

> Một số dịch vụ có giới hạn gói free (Gemini, Groq, Cloudinary, EAS Build…). Mỗi gói đều có hạn mức riêng, đủ dùng cho demo. Ở Bước 0.1, AI agent phải **kiểm tra lại hạn mức hiện tại trên trang chính thức** rồi ghi vào `docs/accounts.md`.

---

## 5. Cấu trúc monorepo (dự kiến)

```
scorns/
├── apps/
│   ├── web/                 # Next.js: storefront + /admin + /shipper + /reheat
│   ├── mobile/              # Expo Router: customer app
│   └── api/                 # Hono + Socket.io + webhooks + jobs + AI agent
│       └── src/
│           ├── config/        # env, database, auth wiring
│           ├── middleware/    # requireRole, currentUser, otpGuard, rate-limit
│           ├── services/      # business logic: auth, catalog, bake, orders, payments, ...
│           ├── repositories/  # Prisma queries
│           ├── adapters/      # payment/, otp/, llm/, push/, delivery/
│           ├── realtime/      # socket server, rooms, emitters
│           ├── jobs/          # sweepExpiredHolds, expirePoints, markNoShows
│           └── utils/         # logger, errors
├── packages/
│   ├── db/                  # Prisma schema, migrations, seed
│   ├── shared/              # Zod schemas, DTO types, socket event contracts, constants
│   ├── domain/              # Pure business logic: pricing, costing, scaler, loyalty, order FSM
│   ├── ui-tokens/           # Vintage palette + typography → Tailwind theme (web & NativeWind)
│   ├── i18n/                # vi.json / en.json shared messages
│   └── config/              # tsconfig bases, biome config
├── tests/
│   ├── e2e-web/             # Playwright
│   └── load/                # k6 scripts + results
├── apps/mobile/.maestro/    # Maestro flows
├── docs/                    # plan, diagrams, adr, learning, testing
├── .agents/                 # Antigravity rules + skills
├── AGENTS.md  CLAUDE.md
└── .github/workflows/
```

Sơ đồ phụ thuộc giữa các package: `docs/diagrams/03-monorepo-structure.md`.

---

## 6. Vai trò và quyền hạn (ai làm được gì)

**Vai trò:** `GUEST` (khách vãng lai) · `CUSTOMER` (khách có tài khoản) · `COUNTER_STAFF` (nhân viên quầy) · `BAKER` (thợ bếp) · `SHIPPER` · `ADMIN` (quản trị viên). Xem use case: `docs/diagrams/06-use-cases.md`.

| Việc | GUEST | CUSTOMER | COUNTER | BAKER | SHIPPER | ADMIN |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| Xem menu, tủ bánh OvenDrop, trang hâm nóng | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Chat với AI Agent (hỏi đáp, xem tủ bánh) | ✅ | ✅ | – | – | – | ✅ |
| Đặt hàng / giữ suất (cần OTP) | ✅ | ✅ | ✅ (đặt hộ tại quầy) | – | – | ✅ |
| Agent tra đơn của chính mình | 🔸 (bằng mã đơn + SĐT đã xác thực) | ✅ | – | – | – | – |
| Tích điểm, đổi thưởng, lên hạng | – | ✅ | – | – | – | – |
| Nhận push khi bánh yêu thích ra lò | – | ✅ (app) | – | – | – | – |
| Xem và xử lý đơn (xác nhận, sẵn sàng, đã lấy) | – | – | ✅ | 👁 | – | ✅ |
| Xử lý ticket do AI chuyển sang | – | – | ✅ | – | – | ✅ |
| Lên lịch mẻ nướng | – | – | – | ✅ | – | ✅ |
| Bắt đầu nướng / báo ra lò | – | – | – | ✅ | – | ✅ |
| Xem số gram cần cân (Batch Scaler) | – | – | – | ✅ | – | ✅ |
| Phân đơn cho shipper | – | – | ✅ | – | – | ✅ |
| Nhận đơn giao, báo đã giao | – | – | – | – | ✅ | ✅ |
| Sửa sản phẩm, giá bán, ảnh, hướng dẫn hâm nóng | – | – | – | – | – | ✅ |
| **Xem/sửa giá nguyên liệu, công thức, giá vốn, biên lãi** | – | – | – | 👁 công thức (không thấy giá) | – | ✅ |
| Cấu hình vùng ship, luật tích điểm, phần thưởng | – | – | – | – | – | ✅ |
| Điều chỉnh điểm của khách (có ghi lý do) | – | – | – | – | – | ✅ |
| Tạo/khóa tài khoản nhân viên | – | – | – | – | – | ✅ |
| Xem nhật ký hội thoại AI, nhật ký thao tác (audit) | – | – | – | – | – | ✅ |

✅ được làm · 👁 chỉ xem · 🔸 có điều kiện · – không được.
Quyền được kiểm tra **ở API** (middleware `requireRole`). Giao diện chỉ ẩn nút cho đẹp, không dựa vào đó để bảo mật.

---

## 7. Danh sách màn hình

Ký hiệu giai đoạn: **MVP** = 4–6 tuần đầu · **P2** = Giai đoạn 2. Sơ đồ điều hướng: `docs/diagrams/15-screen-flow.md`.

### 7.1. Web, phía khách (`apps/web`, route có tiền tố `/[locale]`)

| ID | Màn hình | Route | Nội dung chính | GĐ |
|---|---|---|---|---|
| W01 | Trang chủ | `/` | Banner vintage, khối "Sắp ra lò" (đếm ngược), bánh bán chạy, nút chat AI | MVP |
| W02 | Menu | `/menu` | Lọc theo danh mục, dị ứng (gluten, sữa, trứng, hạt), còn hàng | MVP |
| W03 | Chi tiết bánh | `/menu/[slug]` | Ảnh, giá, thành phần, dị ứng, bảo quản, mẻ sắp ra lò, nút giữ suất/thêm giỏ | MVP |
| W04 | **Tủ bánh OvenDrop** | `/oven` | Lưới bánh theo mẻ: còn X cái, đếm ngược ra lò, cập nhật realtime; Gold thấy nút "giữ sớm" | MVP |
| W05 | Giỏ hàng | `/cart` | Danh sách món, đổi số lượng, nhập voucher | MVP |
| W06 | Thanh toán | `/checkout` | Chọn Nhận tại tiệm / Giao (bản đồ chọn địa chỉ → vùng → phí ship); khách vãng lai nhập tên + SĐT + OTP | MVP |
| W07 | Trả tiền VietQR | `/pay/[orderCode]` | Mã QR, số tiền, nội dung chuyển khoản, đồng hồ 10 phút, **tự chuyển "Đã thanh toán" khi webhook về** | MVP |
| W08 | Theo dõi đơn | `/orders/[code]` | Dòng thời gian trạng thái realtime, hạn lấy bánh, mã nhận hàng | MVP |
| W09 | Đăng nhập / Đăng ký | `/login` | Google · SĐT + OTP; liên kết đơn cũ cùng SĐT | MVP |
| W10 | Tài khoản | `/account` | Hồ sơ, SĐT, địa chỉ, ngôn ngữ, bánh yêu thích | MVP |
| W11 | Đơn của tôi | `/account/orders` | Danh sách đơn, đặt lại 1 chạm | MVP |
| W12 | Điểm & hạng | `/account/loyalty` | Số dư, hạng, tiến độ lên hạng, lịch sử cộng/trừ (ledger), điểm sắp hết hạn | MVP |
| W13 | Đổi thưởng | `/rewards` | Danh mục quà (voucher, bánh free, vé giữ sớm), voucher của tôi | MVP |
| W14 | Chat AI | widget nổi + `/assistant` | Trả lời dạng stream, thẻ "Xác nhận giữ suất", nút "Gặp nhân viên" | MVP |
| W15 | **Hâm nóng chuẩn tiệm** | `/reheat/[slug]` (ngoài locale, siêu nhẹ) | Chọn thiết bị (nồi chiên/lò nướng), nhiệt độ, đồng hồ đếm ngược + chuông (Web Audio) + giữ màn hình sáng; voucher mua lại | MVP |
| W16 | Trang tĩnh | `/about`, `/policies`, `/contact` | Giới thiệu, chính sách hoàn, giờ mở cửa, bản đồ | MVP |
| W17 | 404 / lỗi | – | Minh họa vintage | MVP |
| W18 | Box Builder | `/gift-box` | Kéo thả vị vào hộp 4/6/9 ô, thiệp, giờ giao | P2 |
| W19 | Túi Mù | `/mystery-bag` | Đếm ngược mở bán, số túi còn | P2 |

### 7.2. Web, khu quản trị (`/admin`, tùy vai trò)

Khu quản trị là **web co giãn**: mở trên điện thoại thì tự đổi bố cục (bảng thành thẻ xếp dọc, menu thành thanh tab ở đáy, form thành bảng trượt từ đáy). Không làm màn nhân viên trong app Expo.

| ID | Màn hình | Route | Vai trò | Nội dung | GĐ |
|---|---|---|---|---|---|
| A01 | Đăng nhập nhân viên | `/login` (mục "Tôi là nhân viên") | Staff | Email + mật khẩu | MVP |
| A02 | Tổng quan | `/admin` | ADMIN | Doanh thu hôm nay, số đơn, mẻ đang nướng, cảnh báo biên lãi thấp, ticket mở | MVP |
| A03 | Bảng đơn hàng | `/admin/orders` | COUNTER, ADMIN | Kanban theo trạng thái, realtime, có âm báo đơn mới | MVP |
| A04 | Chi tiết đơn | `/admin/orders/[code]` | COUNTER, ADMIN | Đổi trạng thái, in phiếu (CSS print), lịch sử trạng thái | MVP |
| A05 | Lịch mẻ nướng | `/admin/bakes` | BAKER, ADMIN | Tạo mẻ (bánh, số lượng, giờ ra lò, giờ mở giữ sớm/giữ chung) | MVP |
| A06 | **Màn hình bếp** | `/admin/kitchen` | BAKER | Thẻ to dễ bấm: "Bắt đầu nướng" → "Ra lò"; số đã giữ/còn; nút mở Batch Scaler | MVP |
| A07 | Sản phẩm & danh mục | `/admin/products` | ADMIN | CRUD, ảnh, tên/mô tả song ngữ, dị ứng, giá, hướng dẫn hâm nóng, sinh QR | MVP |
| A08 | Nguyên liệu & giá | `/admin/ingredients` | ADMIN | Đơn vị (g/ml/cái), giá theo gói, lịch sử giá, nhập giá mới | MVP |
| A09 | Công thức (BOM) | `/admin/recipes/[productId]` | ADMIN (BAKER chỉ xem) | Danh sách nguyên liệu/mẻ, sản lượng/mẻ, % hao hụt | MVP |
| A10 | **Batch Scaler** | `/admin/recipes/[productId]/scale` | BAKER, ADMIN | Nhập số bánh muốn nướng → bảng gram đã làm tròn, in ra | MVP |
| A11 | **Giá vốn & biên lãi** | `/admin/costing` | ADMIN | Bảng toàn menu: giá vốn, giá bán, % lãi; chế độ "Nếu bơ tăng 15% thì sao?" | MVP |
| A12 | Khách hàng & điểm | `/admin/customers` | ADMIN | Tra khách, xem ledger, cộng/trừ điểm có lý do | MVP |
| A13 | Phần thưởng & voucher | `/admin/rewards` | ADMIN | Cấu hình quà, luật điểm, hạng | MVP |
| A14 | Hộp thư hỗ trợ | `/admin/support` | COUNTER, ADMIN | Ticket do AI chuyển, xem hội thoại, trả lời khách | MVP |
| A15 | Giao hàng | `/admin/delivery` | COUNTER, ADMIN | Vùng ship (ADMIN), phân shipper (COUNTER) | MVP |
| A16 | Nhân viên | `/admin/staff` | ADMIN | Tạo, khóa, đổi vai trò | MVP |
| A17 | Cài đặt cửa hàng | `/admin/settings` | ADMIN | Giờ mở cửa, phút giữ suất, phút ân hạn, tỷ lệ điểm, ngưỡng cảnh báo lãi | MVP |
| A18 | Nhật ký AI | `/admin/ai-logs` | ADMIN | Hội thoại, tool đã gọi, nhà cung cấp, số token, lỗi | MVP |
| A19 | Tạo túi mù | `/admin/mystery-bags` | ADMIN | P2 | P2 |
| A20 | Phiếu đóng hộp quà (PDF) | `/admin/gift-boxes` | COUNTER | P2 | P2 |

### 7.3. Web cho Shipper (`/shipper`, thiết kế cho màn hình điện thoại)

| ID | Màn hình | Nội dung | GĐ |
|---|---|---|---|
| S01 | Đơn của tôi | Danh sách đơn được giao, địa chỉ, nút gọi khách, mở Google Maps | MVP |
| S02 | Chi tiết giao | "Đã lấy hàng" → "Đã giao" (+ ghi chú); thu hộ = 0 vì đã trả trước | MVP |

### 7.4. Mobile App (`apps/mobile`, chỉ phía khách)

| ID | Màn hình | Ghi chú học mobile | GĐ |
|---|---|---|---|
| M01 | Chọn ngôn ngữ + giới thiệu | `expo-localization`, AsyncStorage | MVP |
| M02 | Đăng nhập (Google, SĐT OTP) | `@better-auth/expo`, SecureStore, deep link | MVP |
| M03 | **Tủ bánh OvenDrop** (tab chính) | FlatList, socket.io client, kết nối lại khi app quay về foreground (AppState) | MVP |
| M04 | Chi tiết bánh + giữ suất | Stack navigation, bottom sheet | MVP |
| M05 | Giỏ & Thanh toán | Dùng chung Zod schema với web | MVP |
| M06 | Trả tiền VietQR | Hiện QR, nút mở app ngân hàng (deep link), chờ realtime | MVP |
| M07 | Đơn của tôi + chi tiết | Pull-to-refresh | MVP |
| M08 | Điểm & đổi thưởng | | MVP |
| M09 | Chat AI | Streaming trên React Native | MVP |
| M10 | Hồ sơ & thông báo | Xin quyền push, bánh yêu thích, đổi ngôn ngữ | MVP |

### 7.5. Màn hình dev/demo (chỉ bật khi `DEMO_MODE=true`)

Bản demo công khai sẽ bật `DEMO_MODE=true` để nhà tuyển dụng tự thử luồng OTP. Bản "thật" thì tắt, các route này trả 404.

| ID | Route | Mục đích |
|---|---|---|
| D01 | `/dev/otp-inbox` | Xem OTP giả lập đã "gửi" |
| D02 | `/dev/styleguide` | Bảng màu, font, component vintage |
| D03 | `/dev/realtime` | Xem sự kiện socket đang phát |

---

## 8. Dữ liệu cần lưu

ERD đầy đủ ở `docs/diagrams/05-erd.md`. Quy ước: tiền lưu **số nguyên VND** (`Int`), thời gian lưu **UTC** (hiển thị theo `Asia/Ho_Chi_Minh`), bảng nào có thể chia theo chi nhánh thì có `branchId`, chữ song ngữ lưu dạng JSON `{ "vi": "...", "en": "..." }`.

| Nhóm | Bảng | Lưu gì | Ghi chú quan trọng |
|---|---|---|---|
| Cửa hàng | `Branch` | Tên, địa chỉ, tọa độ, giờ mở cửa, múi giờ | Hiện có 1 dòng |
| | `StoreSetting` | Cấu hình dạng key–value JSON theo chi nhánh | Phút giữ suất, phút ân hạn, tỷ lệ điểm… |
| Người dùng | `User` | Tên, email, SĐT, `phoneVerified`, `role`, `locale`, `branchId` (nhân viên) | Bảng của Better Auth, thêm trường |
| | `Session`, `Account`, `Verification` | Phiên, liên kết Google, mã OTP | Better Auth quản lý |
| | `Address` | Địa chỉ giao của khách + tọa độ | |
| | `PushToken` | Token Expo push theo thiết bị | |
| | `Favorite` | Bánh yêu thích (để báo khi ra lò) | |
| Sản phẩm | `Category`, `Product` | Tên/mô tả song ngữ, slug, giá bán, dị ứng, cách bảo quản, trạng thái | |
| | `ProductImage` | URL Cloudinary | |
| | `ReheatGuide` | Theo sản phẩm × thiết bị: nhiệt độ, thời gian, các bước | Dùng cho trang QR |
| Mẻ nướng | `BakeBatch` | Sản phẩm, số lượng, giờ ra lò dự kiến/thực tế, trạng thái, `reservedQty`, `soldQty`, giờ mở giữ sớm, giờ mở giữ chung | **Nguồn sự thật của tồn kho** |
| Đơn hàng | `Order` | Mã đơn, kênh (WEB/APP/AGENT/COUNTER), người đặt hoặc tên + SĐT khách vãng lai, hình thức nhận, trạng thái, tiền hàng, phí ship, giảm giá, tổng, `holdExpiresAt`, `pickupDeadline`, địa chỉ (bản chụp) | |
| | `OrderItem` | Sản phẩm, `bakeBatchId`, số lượng, đơn giá và tên (bản chụp) | Lưu bản chụp để sau này đổi giá cũng không làm sai đơn cũ |
| | `OrderStatusHistory` | Từ trạng thái → sang trạng thái, ai đổi, lúc nào | |
| Thanh toán | `Payment` | Nhà cung cấp, số tiền, trạng thái, mã giao dịch ngoài (**duy nhất**), payload gốc | |
| | `WebhookEvent` | Bản ghi webhook đã nhận (**khóa duy nhất** theo nhà cung cấp + mã) | Chống xử lý 2 lần |
| Giao hàng | `DeliveryZone` | Tên vùng, bán kính từ–đến (km), phí | 0–3, 3–7, 7–12 km |
| | `Delivery` | Đơn, shipper, trạng thái, các mốc thời gian | |
| Giá vốn | `Ingredient` | Tên (vi/en), đơn vị gốc (g/ml/cái) | Giá 1 đơn vị được tính từ dòng giá mới nhất, không lưu |
| | `IngredientPrice` | Lịch sử: giá gói, quy cách gói, ngày hiệu lực, người nhập | Để vẽ xu hướng giá |
| | `Recipe` | Gắn với sản phẩm, **sản lượng/mẻ**, chi phí bao bì/cái | |
| | `RecipeItem` | Nguyên liệu, lượng/mẻ, % hao hụt | |
| Tích điểm | `LoyaltyAccount` | Khách, số dư (cache), hạng, tổng chi tiêu trọn đời | |
| | `PointTransaction` | **Sổ cái**: +/− điểm, loại (EARN/REDEEM/EXPIRE/ADJUST/REVERSAL), đơn liên quan, hạn dùng, phần còn lại | Số dư = tổng sổ cái |
| | `Reward` | Loại (VOUCHER/FREE_ITEM/EARLY_ACCESS_PASS), giá điểm, giá trị | |
| | `Redemption` | Lần đổi thưởng | |
| | `Voucher` | Mã, loại, giá trị, hạn, đã dùng ở đơn nào, nguồn (đổi điểm / hoàn no-show / QR hâm nóng) | |
| | `EarlyAccessPass` | Vé giữ suất sớm và hạn dùng | |
| AI & hỗ trợ | `ChatSession`, `ChatMessage` | Hội thoại, tool đã gọi, nhà cung cấp, số token | |
| | `SupportTicket`, `TicketMessage` | Ticket do AI chuyển, người xử lý, trạng thái | |
| | `FaqEntry` | Câu hỏi thường gặp song ngữ | Nguồn kiến thức cho agent |
| Hệ thống | `AuditLog` | Ai đổi gì, trước và sau | Đổi giá, chỉnh điểm, đổi vai trò |
| Giai đoạn 2 | `GiftBox`, `GiftBoxSlot`, `MysteryBagDrop`, `MysteryBagClaim` | | Thiết kế sẵn, chưa tạo |

---

## 9. Luật nghiệp vụ chi tiết

### 9.1. OvenDrop: tủ bánh và giữ suất
Máy trạng thái của mẻ nướng: `docs/diagrams/12-state-bake-batch.md`. Trình tự giữ suất: `07-sequence-ovendrop-reserve-pay.md`.

1. **Mẻ nướng** (`BakeBatch`): `PLANNED → BAKING → OUT → SOLD_OUT` (hoặc `CANCELLED`).
   - `available = quantity − reservedQty − soldQty`.
   - **Chỉ giữ trước món hot.** Mỗi vị là một sản phẩm riêng; sản phẩm có `reservable = true` (matcha, bacon, bắp rang phô mai…) mới được tạo mẻ và cho khách giữ. Món thường (croissant bơ…) chỉ bán tại quầy, không cần giữ. Một đợt nướng 100 cái được tách thành nhiều mẻ, mỗi vị một mẻ.
   - **Mẻ quá giờ.** Đã tới giờ ra lò mà mẻ còn *chưa bắt đầu nướng* thì không hiện cho khách và không giữ được; thợ bấm "Bắt đầu nướng" thì mẻ hiện lại.
   - `bakeMinutes` (phút nướng, ~20 với croissant) và `shelfLifeHours` (ngon nhất trong bao lâu) là thông tin của sản phẩm.
2. **Cửa sổ giữ suất:** từ `publicReserveFrom` (mặc định ra lò − 60 phút). Khách hạng Vàng hoặc có vé giữ sớm được giữ từ `earlyReserveFrom` (sớm hơn 10 phút).
3. **Khóa suất:** khi tạo đơn, API chạy *một câu* UPDATE có điều kiện:
   `UPDATE bake_batch SET reserved_qty = reserved_qty + :n WHERE id = :id AND quantity - reserved_qty - sold_qty >= :n`.
   Nếu số dòng bị ảnh hưởng = 0 thì trả lỗi `SOLD_OUT`. Đơn ở trạng thái `PENDING_PAYMENT`, `holdExpiresAt = now + 10 phút`.
   - **Đơn giữ trước chỉ trả online** (không tiền mặt khi nhận): khi bếp xác nhận `PREPARING` thì khách không hủy được, nên bánh đã làm không bị bỏ phí nếu khách bùng. Tiền mặt chỉ dùng cho đơn mua tại quầy.
4. **Thanh toán:** webhook SePay khớp nội dung chuyển khoản `SCN<orderCode>` và **số tiền ≥ tổng đơn** thì đơn chuyển `PAID`. Đặt `pickupDeadline = giờ ra lò + 30 phút` và phát sự kiện realtime.
5. **Hết hạn chưa trả:** đơn chuyển `EXPIRED`, `reservedQty` trừ lại, tủ bánh cập nhật cho mọi người.
6. **Tiền về sau khi đơn đã hết hạn:** nếu còn hàng thì vẫn nhận đơn; nếu hết thì chuyển `NEEDS_REFUND` và tạo ticket cho nhân viên hoàn tiền thủ công. Có test cho trường hợp này.
7. **Lấy bánh:** nhân viên quét hoặc nhập mã nhận hàng, đơn thành `PICKED_UP`, `reservedQty → soldQty`.
8. **Không đến lấy / huỷ đơn đã trả:** hệ thống không tự huỷ. Nhân viên liên hệ khách rồi bấm "Khách không đến" (đơn `READY`) hoặc "Huỷ đơn" (đơn `PAID`, `PREPARING`, `READY`). Bánh trả về tủ (`reservedQty −n`). Khách nhận **voucher bằng 100% giá trị, hạn 30 ngày**.
   - **Dùng voucher:** mỗi đơn một voucher của chính khách, trừ được cả phí giao. Voucher bị khoá bằng UPDATE có điều kiện nên không thể dùng cho hai đơn. Đơn hết hạn chưa trả thì voucher được trả lại. Voucher lớn hơn đơn: phần dư thành voucher mới cùng hạn, phát khi đơn đã trả. Voucher trả hết đơn: đơn sang `PAID` ngay. Huỷ/không đến một đơn đã dùng voucher: hoàn cả tiền đã chuyển lẫn phần voucher đã dùng.
9. **Bán tại quầy:** nhân viên tạo đơn kênh `COUNTER`, trừ thẳng `soldQty` (cũng là UPDATE có điều kiện).
10. **Thông báo:** khi mẻ chuyển `OUT`, phát `oven:batch-out` qua socket và gửi push cho khách đã "yêu thích" bánh đó.

### 9.2. Đơn hàng
Máy trạng thái đầy đủ: `docs/diagrams/11-state-order.md`.
`PENDING_PAYMENT → PAID → PREPARING → READY → PICKED_UP` hoặc `→ OUT_FOR_DELIVERY → DELIVERED`. Nhánh phụ: `EXPIRED`, `CANCELLED`, `NO_SHOW`, `NEEDS_REFUND`, `REFUNDED`.
Mọi chuyển trạng thái đi qua **một hàm duy nhất** `transitionOrder()` trong `packages/domain`. Hàm này từ chối bước nhảy sai và ghi `OrderStatusHistory`.

### 9.3. Thanh toán (SePay Test mode)
- Adapter `PaymentProvider` có 3 hàm: `createPaymentIntent(order)` (trả về URL ảnh VietQR và nội dung chuyển khoản), `verifyWebhook(req)` và `parseWebhook(body)`.
- Webhook: (1) xác thực chữ ký hoặc API key; (2) lưu `WebhookEvent` với khóa duy nhất, nếu trùng thì trả 200 và bỏ qua; (3) tìm đơn theo mã trong nội dung; (4) chạy trong **một transaction**: tạo `Payment`, chuyển `PAID`, cộng điểm; (5) phát realtime.
- Chạy local: dùng **cloudflared tunnel** (free) để SePay gọi được về máy. Có script `pnpm webhook:simulate` gửi payload mẫu đã ký để test không cần internet.

### 9.4. Giao hàng
- Khách chọn điểm trên bản đồ (MapLibre GL + nền OpenFreeMap từ dữ liệu OSM), chọn phường/xã Đà Nẵng từ API công khai provinces.open-api.vn và nhập số nhà. API tính **khoảng cách đường chim bay (Haversine)** tới tiệm rồi chọn vùng: 0–3 km, 3–7 km, 7–12 km. Ngoài 12 km thì không giao.
- Phí theo vùng do ADMIN cấu hình. Đơn nào cũng chọn giao được: tiệm giao sau khi bánh ra lò. Khách có thể hẹn giờ nhận (không trước giờ ra lò, trong cùng ngày). Đơn giao không có `pickupDeadline`, quầy không bấm "Giao cho khách" hay "Khách không đến" trên đơn này.
- Adapter `DeliveryProvider` có `InHouseDelivery` (MVP); `AhamoveSandbox` để P2.

### 9.5. Giá vốn và nhân mẻ (Cost & Batch Scaler)
Luồng tính: `docs/diagrams/13-activity-costing.md`.
- **Giá 1 đơn vị gốc** = giá gói ÷ quy cách gói (ví dụ bơ 250.000đ / 1.000 g = 250 đ/g).
- **Giá vốn 1 mẻ** = Σ (lượng × (1 + %hao hụt) × giá đơn vị) cho mọi nguyên liệu.
- **Giá vốn 1 cái** = giá vốn mẻ ÷ sản lượng/mẻ + bao bì/cái.
- **Biên lãi gộp %** = (giá bán − giá vốn) ÷ giá bán. Thấp hơn ngưỡng (mặc định 60%) thì cảnh báo đỏ.
- **Đổi giá 1 nguyên liệu** thì mọi sản phẩm dùng nguyên liệu đó được tính lại ngay. Bảng A11 có chế độ "giả sử" (không lưu) để xem tác động trước khi lưu.
- **Batch Scaler:** hệ số = số bánh muốn ÷ sản lượng/mẻ. Lượng mỗi nguyên liệu = lượng gốc × hệ số, **làm tròn tới 1 g** (dưới 10 g thì làm tròn 0,5 g; đơn vị "cái" thì làm tròn lên). Hiển thị kèm tổng khối lượng bột để thợ bếp tự kiểm tra.
- Tất cả là **hàm thuần** trong `packages/domain/costing` và có bộ unit test với số liệu mẫu tính tay.
- Báo cáo toàn menu dùng một câu SQL tổng hợp (Prisma `$queryRaw` hoặc SQL view) để thể hiện kỹ năng SQL. Kết quả phải khớp với hàm TypeScript (có test so sánh).

### 9.6. Tích điểm và đổi thưởng
Luồng: `docs/diagrams/14-loyalty-flow.md`.
- Chỉ `CUSTOMER` có tài khoản mới tích điểm. Khách vãng lai đăng ký bằng **cùng SĐT đã xác thực** trong 30 ngày được **nhận lại điểm** các đơn cũ.
- **Cộng điểm** khi đơn `PAID`: `floor(tổng đã trả ÷ 10.000) × hệ số hạng`. Ghi `EARN` kèm `orderId` (**duy nhất**, không bao giờ cộng 2 lần), hạn = +12 tháng.
- **Hạng** theo tổng chi tiêu trọn đời: Đồng (0) ×1.0 · Bạc (≥ 2 triệu) ×1.2 · Vàng (≥ 5 triệu) ×1.5 *(cấu hình được)*. Quyền của hạng Vàng: giữ suất sớm 10 phút.
- **Đổi thưởng:** trừ điểm bằng một UPDATE có điều kiện `balance >= cost` rồi tạo `REDEEM` và `Voucher`/`EarlyAccessPass`. Không thể đổi 2 lần khi bấm đúp.
- **Hết hạn:** job hằng ngày trừ phần điểm quá hạn theo kiểu FIFO (điểm cũ dùng trước). Mỗi lần trừ ghi một dòng `EXPIRE`.
- **Hủy hoặc hoàn đơn:** ghi `REVERSAL` trừ lại số điểm đã cộng.
- Số dư trong `LoyaltyAccount` chỉ là bản cache. Có job đối soát `Σ ledger == balance` và test cho điều này.

### 9.7. AI Agent trực quầy
Trình tự: `docs/diagrams/09-sequence-ai-agent.md`.
- **Mô hình:** Gemini Flash (free) là chính. Nếu lỗi hoặc hết hạn mức thì tự chuyển sang Groq (free). Cả hai gọi qua Vercel AI SDK (`ToolLoopAgent`).
- **System prompt:** tự trả lời theo ngôn ngữ của khách; **chỉ nói điều có trong dữ liệu tool trả về**; không bịa giá, không tư vấn y tế; với câu hỏi dị ứng luôn khuyên hỏi lại nhân viên nếu dị ứng nặng.
- **Tools** (tool nào cũng gọi chung service với API thường, không có đường tắt):

| Tool | Làm gì | Cần đăng nhập | Cần khách xác nhận |
|---|---|---|---|
| `searchMenu` | Tìm bánh theo tên, vị, dị ứng | – | – |
| `getProductInfo` | Thành phần, dị ứng, bảo quản, hâm nóng | – | – |
| `getOvenBoard` | Mẻ sắp ra lò, còn bao nhiêu | – | – |
| `searchFaq` | Giờ mở cửa, chính sách, giao hàng | – | – |
| `getMyOrders` / `getOrderStatus` | Tra đơn của chính khách | ✅ (hoặc mã đơn + SĐT đã OTP) | – |
| `handoffToStaff` | Tạo ticket, báo realtime cho quầy | – | – |
| `prepareReservation` | Tạo **bản nháp** giữ suất hoặc đơn, trả về thẻ xác nhận | ✅ hoặc OTP | **✅ bắt buộc** (tool approval) |

- **Bảo vệ:** giới hạn 20 tin/10 phút cho mỗi người hoặc IP; giới hạn độ dài tin; chặn lệnh kiểu "bỏ qua hướng dẫn"; không đưa dữ liệu cá nhân của người khác vào prompt; ghi log đầy đủ ở `ChatMessage`. Lưu ý: dữ liệu gửi qua Gemini bản free có thể được Google dùng để cải thiện sản phẩm, nên **không gửi số điện thoại hay địa chỉ** vào prompt (tool trả về đã che bớt).
- **Bộ đánh giá:** `apps/api/src/services/agent/evals/` gồm khoảng 30 câu hỏi mẫu Việt + Anh kèm đáp án kỳ vọng. Chạy `pnpm agent:eval` để chấm tự động (đúng tool, không bịa sản phẩm).

### 9.8. QR Hâm nóng chuẩn tiệm
- Mỗi sản phẩm có QR cố định trỏ tới `https://<web>/reheat/<slug>?src=box`. Quản trị viên in QR từ A07.
- Trang chỉ gồm HTML/CSS và chút JS, **không kéo bundle của cửa hàng**. Mục tiêu Lighthouse Performance ≥ 95 trên 4G.
- Chọn thiết bị → hiện nhiệt độ và các bước → bấm Bắt đầu → đồng hồ đếm ngược (Web Audio phát chuông khi hết giờ, Screen Wake Lock giữ màn hình sáng; trình duyệt không hỗ trợ thì bỏ qua).
- Cuối trang có voucher mua lại (mã dùng 1 lần, giới hạn 1 mã/SĐT/tuần) kèm nút "Đặt lại".

---

## 10. Sự kiện realtime (Socket.io)
Chi tiết: `docs/diagrams/17-realtime-events.md`.

| Room | Ai vào | Sự kiện server → client |
|---|---|---|
| `branch:{id}:oven` | Mọi người xem tủ bánh | `oven:board-snapshot`, `oven:batch-updated`, `oven:batch-out` |
| `order:{code}` | Người đặt đơn (token) | `order:status-changed`, `payment:received` |
| `branch:{id}:staff` | Nhân viên đã đăng nhập | `order:created`, `order:status-changed`, `ticket:created` |
| `branch:{id}:kitchen` | BAKER | `bake:updated` |
| `user:{id}` | Khách đã đăng nhập | `loyalty:points-changed`, `voucher:issued` |

Client **không bao giờ** tự phát sự kiện làm thay đổi dữ liệu. Mọi thay đổi đi qua HTTP API, API ghi DB xong mới phát socket.

---

## 11. Thiết kế: tông vàng nâu vintage

**Cảm hứng:** tiệm bánh Pháp cũ, giấy kraft, tem nhãn in letterpress, gỗ sồi, bơ vàng.

### 11.1. Bảng màu (đã kiểm tra độ tương phản WCAG)

| Token | Hex | Dùng cho | Tương phản trên nền `cream` |
|---|---|---|---|
| `espresso` | `#3B2A1E` | Chữ chính, tiêu đề | 11.8 : 1 ✅ AAA |
| `mocha` | `#5A4636` | Chữ phụ | 7.7 : 1 ✅ AAA |
| `cocoa` | `#6B4226` | **Nút chính** (chữ `cream` trên nền `cocoa` 7.5 : 1) | 7.5 : 1 ✅ |
| `crust` | `#8C5A35` | Link, viền nhấn | 5.0 : 1 ✅ AA |
| `caramel` | `#B7793A` | Icon, viền trang trí, chữ ≥ 24px | 3.1 : 1, **chỉ dùng cho chữ lớn hoặc trang trí** |
| `mustard` | `#D4A24C` | Nhãn "Mới ra lò", huy hiệu (chữ `espresso` 5.9 : 1) | – |
| `butter` | `#EBCB8B` | Nền nổi bật nhẹ, highlight (chữ `espresso` 8.8 : 1) | – |
| `latte` | `#D9C6A5` | Viền, đường kẻ, skeleton | – |
| `cream` | `#F6EEDC` | **Nền chính** | – |
| `parchment` | `#FBF7EE` | Nền thẻ (card), ô nhập | – |
| `sage` | `#5E6E45` | Thành công, "Còn hàng" | 4.8 : 1 ✅ |
| `brick` | `#9E3B2A` | Lỗi, "Hết hàng", cảnh báo lãi thấp | 5.8 : 1 ✅ |
| `dusty` | `#46667A` | Thông tin, trạng thái trung tính | 5.3 : 1 ✅ |

Chế độ tối (tùy chọn): nền `#211812`, chữ `cream`, nút `mustard` với chữ `espresso`.

### 11.2. Chữ
- **Tiêu đề:** *Playfair Display* (serif cổ điển, có bộ dấu tiếng Việt). Kiểm tra lại dấu ở Bước 0.4; nếu lỗi thì đổi sang *Lora*.
- **Nội dung:** *Be Vietnam Pro* (đọc rõ, dấu tiếng Việt đẹp).
- **Số và giá:** chữ số đều độ rộng (`tabular-nums`) để giá và đồng hồ đếm ngược không "nhảy".

### 11.3. Phong cách thành phần
- Góc bo nhỏ (6–8px). Viền 1px `latte`. Đổ bóng rất nhẹ màu nâu, không dùng bóng xám.
- Thẻ sản phẩm kiểu **nhãn tem**: viền nét đứt, góc có "con dấu" giờ ra lò.
- Nền có texture giấy rất nhẹ (SVG noise, độ mờ ≤ 4%). Tắt khi người dùng bật `prefers-reduced-motion` hoặc chế độ tiết kiệm dữ liệu.
- Animation (Motion): nhẹ nhàng, ví dụ thẻ bánh "phồng" khi vừa ra lò. Có tôn trọng `prefers-reduced-motion`.
- Icon nét mảnh (Lucide), màu `cocoa`.

Token được định nghĩa **một lần** trong `packages/ui-tokens`, xuất ra theme Tailwind v4 (web) và NativeWind (mobile).

---

## 12. Chiến lược kiểm thử

Sơ đồ kim tự tháp: `docs/diagrams/20-test-pyramid.md`. Bảng test case (bản theo dõi chính): **bảng tính "Scorns – Test Cases & Load Results"** (https://claude.ai/artifact/BrskATwhcyAhizZpEpq5Sr). Bảng có 3 tab Summary / Test Cases / Load Results, tự đếm Pass/Fail và tải về được dạng .xlsx. Bản sao trong repo: `docs/testing/test-cases.csv` (cho AI agent) và `docs/testing/scorns-test-cases.xlsx`.

| Tầng | Công cụ | Kiểm tra gì | Chạy khi nào | Mục tiêu |
|---|---|---|---|---|
| Unit | **Vitest** | `packages/domain`: giá vốn, scaler, điểm, máy trạng thái đơn, vùng ship | Mỗi lần push (CI) | Độ phủ `domain` ≥ 90% |
| API / tích hợp | **Vitest + Supertest** + Postgres thật (Docker local; **Neon branch** trong CI) | Endpoint, phân quyền, webhook idempotent, chống bán lố | Mỗi PR | Mọi endpoint có test "được phép" và "bị cấm" |
| E2E Web | **Playwright** | Đặt hàng → trả tiền (webhook giả) → admin thấy đơn; tủ bánh realtime 2 tab; đổi thưởng | Mỗi PR (bộ nhỏ), hằng đêm (đầy đủ) | 8–10 luồng chính |
| E2E App | **Maestro** (kịch bản YAML) | Đăng nhập OTP, giữ suất, xem đơn, chat AI | Thủ công trước mỗi bản demo | 4–5 luồng |
| Tải / lưu lượng | **k6** | (1) Duyệt menu; (2) **"10 croissant cuối – 200 người giành"**; (3) socket fan-out; (4) webhook dồn dập | Thủ công, có ghi kết quả | Xem bảng dưới |
| AI eval | Script riêng | Đúng tool, không bịa | Khi sửa prompt hoặc tool | ≥ 90% đạt |

**Kịch bản k6 và chỉ tiêu** (chạy với **API local + Postgres Docker** để không đốt hạn mức free; sau đó chạy nhẹ trên Render chỉ để tham khảo):

| Mã | Kịch bản | Tải | Chỉ tiêu đạt |
|---|---|---|---|
| LT-01 | Duyệt menu + tủ bánh | tăng dần lên 100 người ảo trong 3 phút | p95 < 300 ms, lỗi < 1% |
| LT-02 | **Giành 10 suất cuối** | 200 người ảo bấm giữ cùng lúc | **Đúng 10 đơn giữ thành công, 190 nhận SOLD_OUT, 0 bán lố**, p95 < 800 ms |
| LT-03 | Socket fan-out | 500 kết nối nghe `oven`, phát 1 sự kiện/giây | 99% client nhận trong < 1 s |
| LT-04 | Webhook dồn dập + trùng lặp | 50 webhook/giây, 20% bị gửi trùng | 0 thanh toán trùng, 0 điểm cộng trùng |
| LT-05 | Ngâm (soak) | 30 người ảo trong 20 phút | Bộ nhớ ổn định, không rò kết nối DB |

Kết quả k6 xuất JSON và HTML (`K6_WEB_DASHBOARD_EXPORT`) vào `tests/load/results/`, sau đó chép số liệu vào bảng tính. Đây là con số đẹp để ghi CV.

---

## 13. Lộ trình từng bước nhỏ (mỗi bước đều kiểm tra được)

**Cách dùng:** mỗi bước là một nhiệm vụ cho AI agent (gõ `/next-step` trong Antigravity). Xong bước nào thì đánh dấu `[x]`, commit, rồi mới qua bước sau. Mỗi bước có:
- **Làm:** việc cần làm.
- **Kiểm tra:** cách *tự tay* xác nhận là xong (lệnh chạy, màn hình thấy gì, test nào xanh).
- 🎓 **Học:** khái niệm nên hiểu sau bước đó. Agent sẽ giải thích bằng tiếng Việt, nhất là phần mobile.

Gantt: `docs/diagrams/19-roadmap-gantt.md`. Ước lượng: khoảng 30 ngày làm việc (6 tuần × 5 ngày). Nếu thấy chậm, xem cách cắt giảm ở §16.

### Giai đoạn 0: Nền móng (Tuần 1, ngày 1–3)

- [x] **0.1 Đăng ký tài khoản và ghi hạn mức free**
  - Làm: tạo GitHub repo `scorns`, Vercel, Render, Neon, SePay (bật Test mode), Google Cloud (OAuth client), Google AI Studio (Gemini key), Groq, Cloudinary, Expo. Ghi hạn mức free hiện tại vào `docs/accounts.md` (không ghi secret).
  - Kiểm tra: `docs/accounts.md` có đủ 10 dòng; file `.env.example` liệt kê đủ biến (§15).
  - Tài khoản chưa có thì tạo ở đúng bước cần dùng (cột cuối trong `docs/accounts.md`).
- [x] **0.2 Khởi tạo monorepo**
  - Làm: pnpm workspaces, Turborepo, `packages/config` (tsconfig, Biome), khung trống cho `apps/web`, `apps/api`, `apps/mobile` và các `packages/*`.
  - Kiểm tra: `pnpm install && pnpm build && pnpm lint && pnpm typecheck` đều xanh; `pnpm turbo run build` lần 2 báo *cache hit*.
  - 🎓 Monorepo là gì, workspace, Turborepo cache.
- [x] **0.3 CI trên GitHub Actions**
  - Làm: workflow `ci.yml` chạy lint, typecheck, test trên mỗi push/PR; bật branch protection cho `main`.
  - Kiểm tra: mở PR thử thì thấy dấu ✅; cố tình làm hỏng lint thì thấy ❌.
- [x] **0.4 Design tokens và trang styleguide**
  - Làm: `packages/ui-tokens` (bảng màu §11), theme Tailwind v4 cho web, cài shadcn/ui, font Playfair Display + Be Vietnam Pro, trang `/dev/styleguide`.
  - Kiểm tra: trang hiển thị đủ 13 màu, chữ "Bánh sừng bò nướng mẻ đầu" hiện đúng dấu; công cụ kiểm tra tương phản của trình duyệt không báo lỗi.
- [x] **0.5 API "hello" và deploy Render**
  - Làm: Hono + `/health` (trả version, uptime, kết nối DB), gắn Socket.io chung server, sự kiện `ping/pong`, log bằng pino; deploy lên Render.
  - Kiểm tra: `curl https://<api>/health` trả `{"status":"ok"}`; trang `/dev/realtime` trên web thấy `pong`.
  - 🎓 Server HTTP vs WebSocket; Render ngủ và thức như thế nào.
- [x] **0.6 Web deploy Vercel và proxy `/api`**
  - Làm: Next.js gọi `/api/health` qua rewrites tới Render; mỗi PR có link preview.
  - Kiểm tra: trang chủ trên Vercel hiện "API OK" (lấy từ Render).

### Giai đoạn 1: Dữ liệu, đăng nhập, đa ngôn ngữ (Tuần 1–2)

- [x] **1.1 Prisma schema v1 + seed**
  - Làm: `packages/db` với Branch, StoreSetting, User (+ bảng Better Auth), Category, Product, ProductImage, ReheatGuide; migration lên Neon; seed 1 chi nhánh Đà Nẵng, 6 danh mục, 15 bánh có tên song ngữ.
  - Kiểm tra: `pnpm db:migrate && pnpm db:seed` chạy xong; Prisma Studio thấy 15 sản phẩm; chạy seed lần 2 không tạo trùng.
  - 🎓 Migration là gì; vì sao tiền lưu bằng số nguyên.
- [x] **1.2 Hợp đồng dùng chung**
  - Làm: Zod schema cho Product/Category trong `packages/shared`; API trả dữ liệu đã kiểm tra; Hono RPC client export cho web và app; tài liệu OpenAPI + trang Scalar `/docs`.
  - Kiểm tra: đổi tên một trường trong schema thì `pnpm typecheck` báo lỗi ở cả web và mobile; `/docs` hiển thị API.
- [x] **1.3 Better Auth: Google + nhân viên**
  - Làm: đăng nhập Google cho khách, email + mật khẩu cho nhân viên, plugin admin/roles, middleware `requireRole`, endpoint `/me`.
  - Kiểm tra: đăng nhập Google trên web thấy tên mình; CUSTOMER gọi `/admin/*` nhận 403 (có test API); ADMIN vào được.
- [x] **1.4 OTP số điện thoại (giả lập)**
  - Làm: plugin `phoneNumber` + adapter `OtpSender` (`DevOtpSender` ghi log + lưu cho `/dev/otp-inbox`); giới hạn gửi (3 lần/10 phút/SĐT), sai 5 lần thì khóa 15 phút; chuẩn hóa SĐT Việt Nam về dạng `+84…`.
  - Kiểm tra: đăng nhập bằng SĐT trên web, mã hiện ở `/dev/otp-inbox`; test API cho trường hợp khóa sau 5 lần sai; khi `DEMO_MODE=false` thì mọi route `/dev/*` trả 404.
  - Lưu ý: trên địa chỉ công khai, `/dev/otp-inbox` chỉ ADMIN đã đăng nhập xem được mã (nếu không thì ai cũng đăng nhập được bằng số của người khác).
- [x] **1.6 Song ngữ và giao diện sáng/tối**
  - Làm: `packages/i18n` (vi/en), next-intl cho web (ngôn ngữ nhớ bằng cookie, URL không đổi), nút đổi ngôn ngữ (app làm ở giai đoạn M); script kiểm tra thiếu key.
  - Kiểm tra: đổi ngôn ngữ thì toàn bộ chữ đổi theo; `pnpm i18n:check` báo 0 key thiếu.
- [x] **1.7 Thiết lập hồ sơ sau khi đăng ký**
  - Làm: tài khoản **mới** (SĐT hoặc Google) được đưa tới trang điền họ tên và ngôn ngữ, có nút "Để sau"; trang tài khoản để sửa bất cứ lúc nào.
  - Kiểm tra: đăng ký mới thì thấy trang, bấm "Để sau" thì về trang chủ; đăng nhập lại không thấy nữa.

### Giai đoạn 2: Menu, đặt hàng, thanh toán (Tuần 2–3)

- [x] **2.1 Quản trị sản phẩm** (A07)
  - Làm: CRUD danh mục và sản phẩm, upload ảnh Cloudinary (signed upload), nhập song ngữ, dị ứng, hướng dẫn hâm nóng, ghi `AuditLog` khi đổi giá.
  - Kiểm tra: thêm bánh mới có ảnh thì thấy ngay ở trang menu; đổi giá thì có dòng audit.
- [x] **2.2 Menu và chi tiết bánh** (W01–W03, W16, W17)
  - Kiểm tra: lọc theo "không gluten" ra đúng; Lighthouse SEO ≥ 95; E2E Playwright `menu.spec.ts` xanh.
- [x] **2.3 Mẻ nướng** (A05)
  - Làm: model `BakeBatch`, màn hình lên lịch mẻ, `available` tính đúng. Sản phẩm có cờ `reservable` (chỉ món hot mới tạo mẻ và cho giữ), `bakeMinutes`, `shelfLifeHours`; seed thêm bắp rang và vị matcha, bacon.
  - Kiểm tra: tạo mẻ 12 croissant matcha 15:30 thì trang chi tiết hiện "Mẻ 15:30: còn 12"; tạo mẻ cho bánh không `reservable` thì bị từ chối.
- [x] **2.4 Giỏ hàng và tạo đơn có khóa suất**
  - Làm: giỏ hàng phía client; `POST /orders` kiểm tra bằng Zod, khóa suất bằng UPDATE có điều kiện, `holdExpiresAt`; đơn nhận tại tiệm. Đơn có suất giữ trước chỉ cho trả online (không tiền mặt); sau khi bếp xác nhận thì khách không hủy được.
  - Kiểm tra: **test API "song song"**: 20 request cùng giữ 1 cái từ mẻ còn 5 thì đúng 5 thành công. Unit test máy trạng thái đơn xanh.
  - 🎓 Race condition và vì sao "đọc rồi mới ghi" thì sai.
- [x] **2.5 Thanh toán SePay + VietQR** (W06, W07)
  - Làm: adapter `PaymentProvider` + `SepayProvider`, trang QR có đếm ngược, webhook idempotent, phát `payment:received`; script `pnpm webhook:simulate`; hướng dẫn cloudflared.
  - Kiểm tra: dùng "Giả lập giao dịch" trên dashboard SePay Test thì trong vài giây trang W07 tự chuyển "Đã thanh toán"; gửi trùng webhook thì DB chỉ có 1 `Payment` (có test).
- [x] **2.6 Hết hạn giữ suất**
  - Làm: kiểm tra hết hạn kiểu "lười" + `POST /internal/jobs/sweep` (có khóa bí mật) + workflow GitHub Actions chạy lịch.
  - Kiểm tra: tạo đơn không trả, chờ quá 10 phút (test dùng đồng hồ giả) thì đơn thành `EXPIRED` và số còn lại tăng lại.
- [x] **2.7 Bảng đơn cho quầy** (A03, A04)
  - Làm: kanban realtime, đổi trạng thái qua `transitionOrder`, in phiếu bằng CSS print, nhập mã nhận hàng.
  - Kiểm tra: khách trả tiền thì đơn tự hiện ở cột "Đã thanh toán" kèm âm báo; bước nhảy sai (PAID → DELIVERED) bị từ chối.
- [x] **2.8 Khách vãng lai đặt hàng**
  - Làm: checkout bằng tên + SĐT + OTP, xem đơn bằng mã + SĐT.
  - Kiểm tra: E2E `guest-checkout.spec.ts` xanh (đọc OTP từ inbox dev).

### Giai đoạn 3: OvenDrop realtime + giao hàng (Tuần 3–4)

- [x] **3.1 Tủ bánh realtime** (W04)
  - Làm: room `branch:{id}:oven`, snapshot khi vào, cập nhật khi giữ/hủy/ra lò; token realtime ngắn hạn.
  - Kiểm tra: mở 2 trình duyệt, bên A giữ 2 cái thì bên B thấy số giảm trong < 1 giây (E2E Playwright 2 context).
- [x] **3.2 Màn hình bếp** (A06)
  - Làm: "Bắt đầu nướng" → BAKING, "Ra lò" → OUT (ghi giờ thật), đồng hồ đếm ngược.
  - Kiểm tra: bấm "Ra lò" thì tủ bánh khách hiện huy hiệu "Mới ra lò" màu mustard.
- [x] **3.3 Giữ suất trọn vòng + không đến lấy**
  - Làm: cửa sổ giữ chung/giữ sớm, `pickupDeadline` (chỉ để tham khảo), nhân viên đánh dấu không đến hoặc huỷ đơn sinh voucher hoàn, nhận hàng bằng mã.
  - Kiểm tra: test API cho 4 tình huống: lấy đúng hạn, không đến, tiền về muộn khi còn hàng, tiền về muộn khi hết hàng (thành `NEEDS_REFUND`).
- [x] **3.6 Giao hàng tự giao** (A15, S01–S02)
  - Làm: bản đồ chọn địa chỉ, tính vùng và phí, phân shipper, trang shipper cập nhật trạng thái.
  - Kiểm tra: unit test Haversine với 3 điểm mẫu quanh Đà Nẵng (ví dụ Hội An ngoài 12 km thì không giao); E2E giao một đơn từ đầu tới `DELIVERED`.

- [x] **3.7 Trau chuốt giao diện và hiệu ứng** (chia 6 đợt, mỗi đợt một PR; làm lần lượt)
  - Dùng Motion (đã duyệt) và một phần Joly UI (mã MIT chép vào `components/ui`, chỉnh theo token). shadcn/ui vẫn là lõi vì Joly UI không có card, input, modal, bảng, phân trang.
  - Kiểm tra chung: đủ vi + en và cả hai theme (đạt độ tương phản); bật `prefers-reduced-motion` thì không còn chuyển động; chuyển trang và thêm vào giỏ không làm tải lại trang.
  - [x] **3.7a Nền:** tiếng Anh mặc định; bộ component mới (nút, thẻ, nhãn, ô nhập, modal, tab, bảng, phân trang, thông báo, skeleton); icon cho header và nút; hiệu ứng chuyển trang; trạng thái đang tải; màn mở đầu một lần mỗi phiên; texture giấy.
  - [x] **3.7b Trang khách:** trang chủ (cuộn tới đâu hiện tới đó, đánh giá minh họa), thực đơn lọc bên trái và 9 món mỗi trang, tủ bánh có nhãn/viền và thẻ "phồng" khi ra lò, giới thiệu, liên hệ, đăng nhập 70/30. Ảnh từ Unsplash của chủ dự án và Wikimedia Commons qua Cloudinary. Kèm sửa lỗi: mẻ quá giờ mà chưa nướng không còn giữ được.
  - [x] **3.7c Giỏ hàng:** bảng món 75% và thanh toán bên phải; chọn voucher dùng được thật (lấy trước một phần của 5.2); hiệu ứng thêm vào giỏ. Kèm: header dính trên cùng và menu điện thoại, rà responsive các trang khách (360/768/1024/1366), toast báo đã thêm vào giỏ và nút xem giỏ.
  - [x] **3.7d Khu nhân viên:** khung admin (thanh bên tối) khác khung nhân viên (thanh ngang sáng); đơn hàng thành 4 bảng gọn; nút thêm shipper mở modal; hai tab Bếp / Lịch mẻ; nút lịch mẻ bằng nhau; trang shipper. Kèm: lịch sử đơn ghi đúng người làm (khách, nhân viên, shipper, hệ thống).
  - [x] **3.7e Phân trang** cho mọi danh sách dài (cả API).
  - [x] **3.7f Màn chưa có bước:** Đơn của tôi (W11), Tổng quan (A02), Nhân viên (A16), Cài đặt cửa hàng (A17).
  - Sửa kèm: ngày ISO trong giỏ; lịch sử đơn ghi "bởi nhân viên" cho đơn khách đặt; mẻ quá giờ chưa nướng vẫn giữ suất được.

### Giai đoạn 4: Cost & Batch Scaler (Tuần 4)

- [x] **4.1 Nguyên liệu + lịch sử giá** (A08)
  - Kiểm tra: nhập giá bơ mới thì có dòng `IngredientPrice` mới; giá trên 1 g được tính đúng (unit test).
- [x] **4.2 Công thức** (A09)
  - Kiểm tra: tạo công thức croissant (sản lượng 24/mẻ) gồm 8 nguyên liệu; BAKER xem được nhưng không thấy cột giá.
- [x] **4.3 Bộ máy tính giá vốn** (`packages/domain/costing`)
  - Kiểm tra: ≥ 15 unit test với số liệu tính tay (gồm hao hụt, bao bì, làm tròn); độ phủ ≥ 95%.
- [x] **4.4 Báo cáo biên lãi + "giả sử"** (A11)
  - Làm: câu SQL tổng hợp toàn menu, cảnh báo dưới ngưỡng, thanh trượt "bơ +15%".
  - Kiểm tra: tăng giá bơ thì bánh đang sát ngưỡng chuyển đỏ (< 60%); kết quả SQL khớp hàm TypeScript (test so sánh).
- [x] **4.5 Batch Scaler** (A10)
  - Kiểm tra: nhập 60 croissant thì ra bảng gram đã làm tròn đúng luật; bản in A4 gọn trong 1 trang.

### Giai đoạn 5: Tích điểm và đổi thưởng (Tuần 4–5)

- [ ] **5.1 Sổ cái điểm + cộng điểm + hạng**
  - Kiểm tra: trả đơn 125.000đ thì +12 điểm (Đồng); webhook trùng thì không cộng thêm; job đối soát `Σ ledger == balance` xanh.
- [ ] **5.2 Danh mục quà + đổi + dùng voucher** (W12, W13, A12, A13)
  - Kiểm tra: bấm đổi 2 lần thật nhanh thì chỉ trừ 1 lần; voucher áp dụng đúng ở checkout và không dùng lại được.
- [ ] **5.3 Giữ suất sớm cho hạng Vàng / vé giữ sớm**
  - Kiểm tra: tài khoản Vàng giữ được ở phút −70 (trước giờ mở chung); tài khoản Đồng nhận lỗi `NOT_OPEN_YET`.
- [ ] **5.4 Hết hạn điểm + hoàn điểm khi hủy**
  - Kiểm tra: test đồng hồ giả qua 12 tháng thì có dòng `EXPIRE` theo FIFO.

### Giai đoạn 6: AI Agent (Tuần 5)

- [ ] **6.1 Agent chỉ đọc**
  - Làm: Vercel AI SDK, `LlmProvider` (Gemini → Groq), tools `searchMenu`, `getProductInfo`, `getOvenBoard`, `searchFaq`; endpoint stream `/agent/chat`.
  - Kiểm tra: `pnpm agent:eval` ≥ 90% đạt trên bộ câu hỏi đọc; hỏi một món không có trong menu thì agent nói "không có", không bịa.
- [ ] **6.2 Tra đơn + chuyển nhân viên** (A14)
  - Kiểm tra: khách A hỏi đơn của khách B thì bị từ chối; nói "tôi muốn khiếu nại" thì quầy nhận `ticket:created` realtime.
- [ ] **6.3 Giữ suất hộ khách (cần xác nhận)**
  - Làm: `prepareReservation` với tool approval, thẻ xác nhận trên UI, bấm xác nhận mới gọi `POST /orders`.
  - Kiểm tra: test chứng minh **không có đơn nào được tạo nếu khách chưa bấm xác nhận**.
- [ ] **6.4 Bảo vệ và quan sát**
  - Làm: rate limit, giới hạn token, bộ test prompt injection (10 câu), log vào `ChatMessage`, trang A18.
  - Kiểm tra: 10/10 câu tấn công bị từ chối đúng; tắt Gemini key thì tự chuyển sang Groq.
- [ ] **6.5 Giao diện chat web** (W14)
  - Kiểm tra: mở ô chat trên mọi trang khách, câu trả lời hiện dần.

### Giai đoạn 7: QR Hâm nóng (Tuần 5–6)

- [ ] **7.1 Trang `/reheat/[slug]`** (W15)
  - Kiểm tra: Lighthouse mobile Performance ≥ 95; hết giờ thì có chuông; màn hình không tắt khi đang đếm.
- [ ] **7.2 In QR + voucher mua lại**
  - Kiểm tra: quét QR in từ A07 bằng điện thoại thì mở đúng trang; mỗi SĐT chỉ nhận 1 voucher/tuần.

### Giai đoạn 8: Kiểm thử tổng, tải, hoàn thiện (Tuần 6)

- [ ] **8.1 Bộ E2E Playwright đầy đủ** (8–10 luồng) chạy hằng đêm trong CI.
- [ ] **8.3 k6 LT-01 → LT-05**. Ghi kết quả vào bảng tính và `tests/load/results/`. Kiểm tra: LT-02 đúng 10 đơn thành công.
- [ ] **8.4 Rà soát bảo mật:** checklist OWASP cơ bản, header bảo mật, CORS, rate limit, không lộ secret (chạy `gitleaks`), test phân quyền đủ mọi vai trò.
- [ ] **8.6 Hồ sơ dự án:** README có ảnh/GIF, video demo 2–3 phút, kịch bản demo, gạch đầu dòng CV (§18).

### Giai đoạn M: App mobile (làm sau, vừa làm vừa học)

Tách riêng để tôi tự học React Native. Agent **không** làm các bước này trừ khi tôi yêu cầu; khi làm thì giải thích từng phần và so sánh với web. Số bước giữ nguyên như cũ để khớp với `docs/testing/` và `docs/learning/`. Khung app (Expo Router, NativeWind, gọi `/health`) đã có, còn bước thử trên điện thoại.

- [ ] **0.7 Khung app Expo**
  - Làm: Expo Router, NativeWind dùng chung token, màn hình gọi `/health`.
  - Kiểm tra: quét QR bằng Expo Go trên điện thoại thấy "API OK" với màu vintage.
  - 🎓 **Bài mobile #1:** React Native khác React web ở đâu (`View`/`Text` thay `div`/`p`, không có CSS cascade, Metro bundler, Expo Go vs development build).
- [ ] **1.5 Đăng nhập trên app**
  - Làm: `@better-auth/expo`, lưu phiên trong SecureStore, đăng nhập Google qua trình duyệt hệ thống + deep link, đăng nhập OTP.
  - Kiểm tra: đăng nhập trên điện thoại, tắt hẳn app rồi mở lại vẫn còn đăng nhập.
  - 🎓 **Bài mobile #2:** deep link, SecureStore vs AsyncStorage, vì sao app không dùng cookie như web.
- [ ] **3.4 OvenDrop trên app** (M03–M07)
  - Làm: tab tủ bánh, chi tiết + giữ suất, thanh toán (nút mở app ngân hàng), đơn của tôi; socket tự kết nối lại khi app quay về foreground.
  - Kiểm tra: giữ suất trên điện thoại thì web thấy số giảm ngay; tắt Wi-Fi rồi bật lại thì app tự cập nhật.
  - 🎓 **Bài mobile #3:** FlatList vs map, vòng đời app (AppState), giữ kết nối khi chạy nền.
- [ ] **3.5 Thông báo đẩy**
  - Làm: `PushSender` (Expo), xin quyền, lưu `PushToken`, gửi khi bánh yêu thích ra lò và khi đơn READY.
  - Kiểm tra: trên **Android dev build**, bấm "Ra lò" trên web thì điện thoại rung trong ~5 giây.
  - 🎓 **Bài mobile #4:** dev build vs Expo Go; vì sao iOS push cần tài khoản Apple trả phí.
- [ ] **5.5 Màn hình điểm trên app** (M08)
- [ ] **6.6 Chat AI trên app** (M09)
  - Kiểm tra: hỏi trên app thì câu trả lời hiện dần; bàn phím không che ô nhập.
  - 🎓 **Bài mobile #5:** stream văn bản trên React Native, bàn phím che ô nhập (KeyboardAvoidingView).
- [ ] **8.2 Maestro** 4–5 luồng app. Kiểm tra: `maestro test .maestro/` xanh trên máy ảo Android.
- [ ] **8.5 Build app Android** (APK qua EAS internal distribution hoặc build local) và đính kèm vào GitHub Release.

### Giai đoạn 2 của sản phẩm (sau MVP)
- [ ] P2.1 Visual Box Builder (dnd-kit, xuất phiếu bếp PDF)
- [ ] P2.2 Túi Mù Cuối Ngày (drop có hẹn giờ, push kín cho khách hạng Bạc trở lên, chống bán lố như OvenDrop)
- [ ] P2.3 Ahamove sandbox (`DeliveryProvider`)
- [ ] P2.4 Web Push cho người dùng web
- [ ] P2.5 Nhiều chi nhánh (chọn chi nhánh, tồn kho theo chi nhánh)
- [ ] P2.6 Tìm kiếm ngữ nghĩa cho agent (pgvector)

---

## 14. Định nghĩa "Xong" cho mọi bước (Definition of Done)
1. Đạt đúng mục **Kiểm tra** của bước.
2. `pnpm lint && pnpm typecheck && pnpm test` xanh, CI xanh.
3. Có test mới cho logic mới; thêm dòng vào `docs/testing/test-cases.csv` nếu là luồng người dùng.
4. Không có chuỗi giao diện viết cứng, mọi chữ đi qua i18n (vi + en).
5. Không có secret trong code; biến mới có trong `.env.example`.
6. Commit theo Conventional Commits (tiếng Anh), đánh dấu `[x]` trong plan.
7. Agent viết 3–5 câu tiếng Việt giải thích đã làm gì và vì sao (mục 🎓).

---

## 15. Tài khoản và biến môi trường cần chuẩn bị

| Dịch vụ | Dùng cho | Biến môi trường (dự kiến) |
|---|---|---|
| Neon | Postgres | `DATABASE_URL`, `DIRECT_URL` |
| Better Auth | Phiên đăng nhập | `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` |
| Google Cloud | Đăng nhập Gmail | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| SePay (Test) | Thanh toán | `SEPAY_WEBHOOK_SECRET`, `SEPAY_BANK_ACCOUNT`, `SEPAY_BANK_CODE` |
| Google AI Studio | Gemini | `GOOGLE_GENERATIVE_AI_API_KEY` |
| Groq | AI dự phòng | `GROQ_API_KEY` |
| Cloudinary | Ảnh | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Expo | Push, build | `EXPO_ACCESS_TOKEN` |
| Nội bộ | Job, token realtime | `INTERNAL_JOB_SECRET`, `REALTIME_TOKEN_SECRET` |
| Cấu hình | | `WEB_ORIGIN`, `API_ORIGIN`, `DEMO_MODE=true`, `OTP_PROVIDER=dev`, `PAYMENT_PROVIDER=sepay`, `LLM_PRIMARY=gemini`, `LLM_FALLBACK=groq` |

---

## 16. Rủi ro và cách giảm

| Rủi ro | Khả năng | Ảnh hưởng | Cách giảm |
|---|---|---|---|
| Ôm quá nhiều trong 6 tuần | Cao | Cao | Đúng thứ tự §13; nếu trễ > 3 ngày thì dời Bước 3.6 (giao hàng) và 5.3 sang P2 |
| Hạn mức free của Gemini/Groq thay đổi | Trung bình | Trung bình | Adapter + dự phòng; có câu trả lời mẫu khi cả hai cùng lỗi |
| Render ngủ khi demo | Cao | Trung bình | Đánh thức trước demo; quay video demo dự phòng |
| SePay Test mode đổi cách hoạt động | Thấp | Trung bình | Script `webhook:simulate` vẫn demo được luồng |
| AI viết code sai phiên bản thư viện | Trung bình | Trung bình | Luật trong `AGENTS.md`: đọc `package.json` và tài liệu chính thức trước khi viết |
| Học mobile chậm | Trung bình | Trung bình | App chỉ có 10 màn hình; dùng chung logic; mỗi bước có bài giảng nhỏ |

---

## 17. Làm việc với AI agent (Antigravity) mỗi ngày

1. Mở repo bằng Antigravity. Agent tự đọc `AGENTS.md` và `.agents/rules/`.
2. Gõ **`/next-step`**: agent tìm bước `[ ]` đầu tiên trong §13, trình bày kế hoạch ngắn và **chờ bạn đồng ý** rồi mới code.
3. Xong thì gõ **`/verify-step`**: agent chạy đúng mục Kiểm tra, báo kết quả, đánh dấu `[x]` và gợi ý commit.
4. Gặp khái niệm mobile lạ thì gõ **`/explain-mobile <chủ đề>`**: agent giải thích bằng tiếng Việt, so sánh với web.
5. Sửa database thì agent dùng skill **`db-change`**: migration an toàn, seed, cập nhật ERD.
6. Thêm test thì dùng skill **`add-test-case`** để ghi vào CSV đúng định dạng.
7. Ra quyết định kỹ thuật lớn thì dùng skill **`write-adr`**.

---

## 18. Gợi ý gạch đầu dòng cho CV (điền số thật sau khi chạy k6)

- Built a full-stack bakery commerce platform (**Next.js 16 web, Expo React Native app, Hono/Node API**) in a **Turborepo monorepo** sharing Zod contracts and domain logic across web, mobile and backend.
- Designed **real-time "OvenDrop" inventory** with Socket.io and **atomic conditional updates in PostgreSQL**; load-tested with k6: *200 concurrent users competing for 10 items → 0 oversells, p95 = ___ ms*.
- Integrated **VietQR bank-transfer payments** via SePay webhooks with **idempotent processing** and an adapter pattern for swappable providers.
- Implemented a **ledger-based loyalty system** (tiers, FIFO point expiry, race-safe redemption).
- Shipped an **AI customer-service agent** (Vercel AI SDK, Gemini with Groq fallback) using tool calling with **human-approval for write actions**, prompt-injection tests and an automated eval suite (___% pass).
- Built **recipe costing & batch scaling** that recalculates menu-wide margins instantly when ingredient prices change.
- Test suite: Vitest, Supertest, Playwright, Maestro, k6; CI/CD with GitHub Actions to Vercel, Render and Neon.

---

## Phụ lục: Thuật ngữ nhanh

| Thuật ngữ | Giải thích một câu |
|---|---|
| Monorepo | Nhiều app/package trong một kho Git, dùng chung code |
| Adapter | Lớp "ổ cắm" để thay dịch vụ ngoài mà không sửa phần lõi |
| Atomic update | Câu lệnh DB vừa kiểm tra vừa ghi trong một bước, không ai chen vào giữa được |
| Idempotent | Gọi 1 lần hay 10 lần thì kết quả vẫn như nhau |
| Webhook | Dịch vụ ngoài chủ động gọi vào API của mình để báo tin (ví dụ "tiền đã về") |
| Ledger | Sổ cái: chỉ ghi thêm dòng, không sửa xóa; số dư = tổng các dòng |
| Tool calling | AI không tự trả lời bừa mà gọi hàm của mình để lấy dữ liệu thật |
| Tool approval | Hàm có tác dụng thật (tạo đơn) phải chờ người dùng bấm đồng ý |
| ADR | Ghi chép ngắn "đã chọn gì, vì sao, đánh đổi gì" |
| p95 | 95% request nhanh hơn con số này |
| Dev build | Bản app của riêng bạn (có native code tùy biến), khác Expo Go dùng chung |
