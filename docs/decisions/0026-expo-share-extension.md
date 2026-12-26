# 0026 iOS 공유 확장은 expo-share-extension 으로 React Native 화면을 띄운다

- 상태: 제안
- 날짜: 2026-12-17
- 정한 곳: 이슈 #326, #321 검증 결과 댓글(12/17)

## 정한 것

- iOS 공유 확장은 `expo-share-extension` **6.0.0-beta** 로 만든다. 확장 안에서 React Native 화면(`index.share.js`)을 띄우고, 공유 시트를 떠나지 않고 그 자리에서 저장한다.
- 앱 세션 토큰(0025)은 Expo 공식 `expo-secure-store` 로 키체인에 둔다.
- 앱에서도 서버 응답은 웹과 같이 `zod` 로 검사한다(0001, C-51).
- 라이브러리가 확장의 최소 iOS 를 15.1 로 박아 SDK 58(16.4 이상)에서 빌드가 깨지는 것은 로컬 config plugin(`apps/mobile/plugins/with-share-extension-deployment-target.js`)으로 맞춘다.
- 공유 시트는 웹뷰를 띄울 수 없는 곳이라 앱에 React Native 화면을 둔다 — `.claude/rules/mobile.md` 에 적은 예외다. 색 · 글자 · 그림자는 웹과 같은 토큰(`@checkout/shared` 의 `designTokens`, 0028)에서 꺼낸다.

## 왜

- Swift 코드(SwiftUI)를 최대한 피하고 웹 파트가 읽고 고칠 수 있는 TypeScript 로 만들기로 했다(12/17 재윤).
- Expo 공식 모듈에는 확장 안에서 화면을 그리는 것이 없다. `expo-sharing` 은 공유하면 앱을 연다.
- 정식판 5.0.6 은 SDK 54 까지이고 SDK 57 에서 켜지자마자 죽는다는 이슈(#121)가 있다. SDK 55 이상 고침은 6.0.0-beta 에만 있다.
- 12/17 iOS 27.3 시뮬레이터(Xcode 27.3)에서 확인: 확장이 켜지고(새 아키텍처), 사파리에서 공유한 링크를 받고, 앱이 키체인에 쓴 값을 확장이 읽고, 확장에서 앱을 연다(앱이 켜져 있을 때 · 꺼져 있을 때).

## 버린 안

- `@bacons/apple-targets` + SwiftUI — 시트가 빠르고 가볍지만 Swift 코드가 300줄 안팎 생기고 웹 파트가 유지하기 어렵다.
- `expo-sharing`(Expo 공식) — 앱 세션이 필요 없지만, 공유할 때마다 사용자가 보던 앱(인스타그램 등)을 떠나 CheckOut 으로 넘어간다.
- `expo-share-extension` 5.0.6 — SDK 58 에서 돌지 않는다.

## 알아 둘 것

- 베타 판이다. 정식판이 나오면 올리고, 최소 iOS 보정 플러그인을 지울 수 있는지 본다.
- 공유 확장의 메모리 한도는 약 120MB 다. React Native 가 같이 뜨므로 실기기 Release 빌드에서 확인해야 한다. 확장 화면에는 React Query 같은 라이브러리를 들이지 않는다.
- 확장에서 앱 열기(`openHostApp`)는 Apple 이 공식으로 열어 둔 방법이 아니다(응답자 체인으로 `UIApplication` 을 찾는 우회). iOS 업데이트나 앱 심사에서 막힐 수 있어 `useShareFlow` 의 `openApp` 한 곳에서만 부른다. 앱 URL 스킴(운영 `checkoutapp` · dev 앱 `checkoutapp-dev`, `app.config.ts`)이 있어야 한다. 빈 경로(`''`)로 부르면 6.0.0-beta 의 Swift 쪽이 경로를 나눠 첫 조각을 꺼내다 확장이 죽는다(Index out of range) — `'/'` 처럼 경로를 넣어 부른다.
- 네이티브 코드가 있어 Expo Go 로는 띄울 수 없다 — 개발 빌드가 필요하다(#323). 확장 번들은 metro 가 `index.share.js` 에서 따로 만든다(`metro.config.js`).

## 다시 열 조건

실기기에서 메모리 한도를 넘으면, 라이브러리가 Expo SDK 업그레이드를 따라오지 못하면, `openHostApp` 이 막히면 — SwiftUI 타깃이나 `expo-sharing` 을 다시 본다.

관련 기준: `docs/code-standards.md` C-41 · 결정 기록 0025 · 0027(안드로이드 공유 시트) · 0028(앱 디자인 토큰)
