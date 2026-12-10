# Học Mobile (React Native + Expo) cho người đã biết Web

Tài liệu này đi kèm các bài 🎓 trong `docs/plan.md`. Mỗi bài ngắn, so sánh trực tiếp với thứ bạn đã quen ở web. AI agent sẽ mở rộng từng bài khi bạn gõ `/explain-mobile <chủ đề>`.

## Bức tranh tổng thể
- **React Native** dùng React để vẽ **thành phần giao diện thật của điện thoại** (không phải HTML). Bạn vẫn viết component, hook, props, state như web.
- **Expo** là bộ công cụ bọc quanh React Native. Nó lo phần build, thư viện native (camera, push, secure storage…) và điều hướng (Expo Router), để bạn ít phải động vào Android Studio hay Xcode.
- **Expo Router** điều hướng theo file, giống App Router của Next.js: `app/(tabs)/oven.tsx` trở thành tab "Oven".

## Bài 1: Từ `div` sang `View` (Bước 0.7)
| Web | React Native | Ghi chú |
|---|---|---|
| `<div>` | `<View>` | Khối chứa |
| `<p>`, `<span>` | `<Text>` | **Mọi chữ phải nằm trong `<Text>`**, không thì app báo lỗi |
| `<img>` | `<Image>` / `expo-image` | Phải khai báo kích thước |
| `<button onClick>` | `<Pressable onPress>` | Không có hover, chỉ có nhấn |
| `<input>` | `<TextInput>` | Bàn phím ảo có thể che ô nhập |
| CSS file, cascade | `style` object / NativeWind `className` | **Không kế thừa style** (trừ chữ lồng trong `<Text>`) |
| Flexbox mặc định `row` | Flexbox mặc định **`column`** | Hay bị nhầm nhất |
| Cuộn trang tự nhiên | Phải dùng `ScrollView` / `FlatList` | |
| Vite/Webpack | **Metro** bundler | `npx expo start` |
| Mở trình duyệt | **Expo Go** (quét QR) hoặc **development build** | |

## Bài 2: Đăng nhập trên app (Bước 1.5)
- Web lưu phiên bằng **cookie httpOnly**. App **không có cookie tự động** như vậy, nên lưu token/phiên trong **SecureStore** (Keychain trên iOS, Keystore trên Android). Tuyệt đối không lưu token trong AsyncStorage.
- **Deep link** `scorns://auth-callback`: khi đăng nhập Google, app mở trình duyệt hệ thống. Google xong thì trình duyệt "gọi" lại app bằng đường link riêng này.
- `@better-auth/expo` lo hầu hết việc trên. Bạn chỉ cần cấu hình `scheme` trong `app.json`.

## Bài 3: Danh sách và vòng đời app (Bước 3.4)
- **FlatList** chỉ vẽ những dòng đang hiện trên màn hình (virtualization). Đừng dùng `array.map` cho danh sách dài.
- **AppState**: app có 3 trạng thái `active` / `background` / `inactive`. Khi quay lại `active` phải **kết nối lại socket và lấy snapshot mới**, vì điện thoại hay ngắt mạng khi app chạy nền.
- **NetInfo**: biết đang có mạng hay không để hiện banner "Mất kết nối".

## Bài 4: Push notification và dev build (Bước 3.5)
- **Expo Go** là app dùng chung, không chứa cấu hình riêng của bạn. Muốn nhận push từ xa hoặc dùng native module riêng thì cần **development build** (bản app của riêng bạn).
- Android: build free bằng EAS (có hạn mức) hoặc build local bằng Android Studio.
- iOS: push thật cần **Apple Developer Program (99 USD/năm)**, nên dự án này chỉ test push trên Android.
- Luồng: xin quyền → lấy **Expo push token** → gửi token lên API (`PushToken`) → API gọi Expo Push Service → điện thoại nhận.

## Bài 5: Chat streaming và bàn phím (Bước 6.5)
- Hiện chữ chạy từng phần (stream) giống web, dùng chung hook từ AI SDK nếu tương thích; nếu không thì đọc stream bằng `fetch` + reader.
- `KeyboardAvoidingView` (hoặc thư viện keyboard-controller) giúp ô nhập không bị bàn phím che.
- Danh sách tin nhắn dùng `FlatList` đảo ngược (`inverted`) để tin mới nằm dưới cùng.

## Những thứ dùng chung với Web (không phải học lại)
TypeScript, React hooks, TanStack Query, Zod, React Hook Form, i18n messages, design tokens, toàn bộ `@scorns/shared` và `@scorns/domain`.

## Cách chạy app khi phát triển
1. `pnpm --filter mobile start`, quét QR bằng Expo Go (Android/iOS).
2. Máy ảo Android: cài Android Studio, mở emulator, bấm `a` trong terminal Expo.
3. Khi cần push: `eas build --profile development --platform android`, cài file APK lên máy.
