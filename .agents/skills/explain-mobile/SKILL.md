---
name: explain-mobile
description: Teach a React Native / Expo concept to a web developer in simple Vietnamese, using the Scorns codebase as the example. Use when the developer types /explain-mobile <topic> or is confused by mobile code.
---

# Explain mobile

1. Identify the topic (e.g. FlatList, AppState, SecureStore, deep links, dev build, push, NativeWind, Expo Router layouts, KeyboardAvoidingView).
2. Answer in **Vietnamese**, structured as:
   - **Nói ngắn gọn:** one-sentence definition
   - **Ở web bạn đã biết:** the closest web equivalent
   - **Khác nhau ở đâu:** 2–4 bullets
   - **Trong Scorns:** point to the actual file/line in `apps/mobile` (or where it will be used)
   - **Ví dụ nhỏ:** ≤ 20 lines of TypeScript with English comments
   - **Lỗi hay gặp:** 1–3 pitfalls
3. If the concept isn't covered in `docs/learning/mobile-for-web-devs.md`, add a short section there (in Vietnamese) and tell the developer.
4. Check facts against the official Expo / React Native docs for the installed SDK version. Don't guess.
