---
paths:
  - 'apps/mobile/**'
---

# 앱 (apps/mobile)

앱은 웹뷰를 감싸는 셸이다. 화면은 웹(`apps/web`)에서 만든다.

- 앱에 화면을 새로 만들지 않는다. 앱에 들어가는 것은 웹뷰 설정, 네이티브만 할 수 있는 기능(푸시·사진·공유 등), 그리고 웹과 주고받는 메시지다.
  공유 시트는 예외다 — OS 공유 확장에는 셸의 웹뷰를 띄울 수 없어 RN 으로 직접 그린다(결정 기록 0026).
- 웹 ↔ 앱 메시지 형식(브리지)은 결정 기록 0020 — 정의는 `packages/shared` 의 `app-bridge.ts` 한 곳, 셸이 받는 곳은 `src/features/shell/utils.ts` 의 `handleWebMessage`(출처 · 스키마로 거름). 메시지는 더하기만 한다. 새 메시지가 필요하면 만들기 전에 사람에게 묻는다.
- 패키지는 `apps/mobile` 에서 `npx expo install <패키지>` 로만 설치한다 — SDK 와 맞는 버전을 고른다.
  `expo install` 은 PATH 의 `pnpm` 을 부른다. `pnpm -v` 가 루트 `package.json` 의 `packageManager`(10.x)와 다르면 실패한다 — `corepack enable` 등으로 맞춘 뒤 쓴다. 그래도 못 쓰면 Expo 가 고른 버전 그대로 `corepack pnpm --filter @checkout/mobile add` 로 넣고 PR 리뷰 포인트에 적는다.
- 폴더: 기능은 `src/features/<기능>/`(컴포넌트 · 그 기능의 순수 함수 `utils.ts` 하나 · `utils.test.ts`), 기능이 기대지만 소유하지 않는 기반(환경 값 등)은 `src/lib/`. 가져오기는 `@/` (C-06 · C-07 · C-09).
- 파일 이름은 컴포넌트 파일도 kebab-case(`web-view-shell.tsx`, 컴포넌트 이름은 `WebViewShell`) — Expo 기본 템플릿 · 문서와 같게. `StyleSheet.create` 결과는 `styles`(RN 관례). 색 같은 뜻 있는 값은 이름 붙은 상수(C-54).
- RN 으로 직접 그리는 화면(공유 시트)의 색 · 글자 · 그림자는 `@checkout/shared` 의 `designTokens`(웹 토큰과 같은 JSON 에서 만든 생성 파일)에서 꺼낸다 — 토큰 값을 손으로 옮겨 적지 않는다(결정 기록 0028).
  간격 · 반경 · 크기는 이름이 곧 값이라 숫자로 바로 쓴다(`padding: 16`). 토큰 단계(`designTokens.spacing` · `radius` · `dimension`)에 있는 값만 쓴다.
  시안에는 있는데 토큰에 없는 값은 웹과 같이 `⚠️ C-56 예외: <시안 토큰 이름>(<값>)` 주석과 함께 쓰고, 디자인 파트에 토큰 추가를 요청한다. 토큰이 생기면 예외를 지운다.
- 위 네 줄은 앱 코드 기준이 앱 장부로 옮겨지기 전까지의 기준이다(#322).
- `ios/` · `android/` 폴더는 생성물이다. 손으로 만들거나 고치지 않고 `app.json` 과 config plugin 으로 설정한다.
- 네이티브 코드가 있는 라이브러리를 더하면 Expo Go 로는 못 띄운다. 개발 빌드가 필요하다고 보고에 적는다.
- Expo API 는 SDK 마다 바뀐다. `package.json` 의 `expo` 메이저 버전에 맞는 문서(`https://docs.expo.dev/versions/v<메이저>.0.0/`)를 본다.
- 컴포넌트 나누기·메모이제이션 기준은 웹과 같다 (C-55 · C-20).
