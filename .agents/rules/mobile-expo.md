---
trigger: glob
globs: "apps/mobile/**"
description: Rules for the Expo / React Native customer app, including how to teach the developer.
---

# Mobile (apps/mobile)

## Teaching requirement
The developer knows React for the web but has **never built a mobile app**. For every mobile change:
- Explain it in Vietnamese and map it to the web equivalent (e.g. "`<Pressable>` ≈ `<button>`; no hover on touch screens").
- Point to the matching lesson in `docs/learning/mobile-for-web-devs.md`, and extend that doc if a new concept appears.
- Prefer the simplest Expo-supported solution over clever custom native code.

## Rules
- Expo Router with file-based routes in `app/`. Bottom tabs: `oven` (home), `orders`, `rewards`, `chat`, `profile`.
- Install native packages with `npx expo install <pkg>` so versions match the SDK. Do not use `npm i` for those.
- Styling with NativeWind classes built from `@scorns/ui-tokens`. All text must be inside `<Text>`. Flex direction defaults to column.
- Lists use `FlatList` (or FlashList if already installed), never `.map` for long lists.
- Session storage: `@better-auth/expo` with `expo-secure-store`. Never store tokens in AsyncStorage.
- Networking: the typed client + TanStack Query from `@scorns/shared`. The API base URL comes from `EXPO_PUBLIC_API_URL`.
- Realtime: reconnect and re-fetch the snapshot on `AppState` → `active` and on network regain (NetInfo).
- Push: `expo-notifications`; ask for permission at a meaningful moment (after the first reservation), not on launch. Remote push requires an **Android development build**, because iOS needs a paid Apple account (out of scope).
- Deep links use scheme `scorns://`; payment screens can open bank apps via VietQR deep links when available.
- Keep the app to the screens in plan §7.4 (M01–M10). Do not port admin screens to mobile.
- E2E: add or update a Maestro flow in `.maestro/` for each user-visible flow. Give `testID`s to tappable elements.
