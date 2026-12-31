# 앱 코드 기준 장부

앱(`apps/mobile`)에만 있는 기준을 번호(`M-xx`)로 모은다. 웹과 같은 기준은 웹 장부(`docs/code-standards.md`, `C-xx`)를 가리키기만 하고 여기 다시 쓰지 않는다 — 아래 "웹 장부 번호 적용표"가 어느 C 번호가 앱에 걸리는지 정한다.
리뷰어는 코멘트에 번호를 인용한다 — `[제안] M-05 Kotlin 을 문자열로 만들지 말고 modules/ 에 파일로 두어 주세요`.

앱은 웹뷰 셸로 시작했지만 네이티브 기능은 더 늘어난다. 그래서 기준은 두 겹이다 — 지금 정할 수 있는 **원칙**은 번호로 두고, 푸시 · 권한 · 딥링크처럼 생겨 봐야 알 수 있는 것은 그 기능을 들일 때 결정 기록으로 정한다(M-16). 앱 기준은 공식 문서(Expo · React Native · react-native-webview · Apple · Android · OWASP MASVS)와 운영 중인 공개 Expo/RN 앱의 실제 모양을 근거로 잡았다.

## 읽는 법

칸 모양 · 걸리는 방식(`기계` · `예시` · `글`) · 위반 목록(`docs/code-standards-violations.md`) · 번호를 지우거나 합칠 때의 결번 표는 웹 장부 "읽는 법" · "기준을 더하거나 바꿀 때"와 같다.
M 번호도 `scripts/check-standards-index.mjs` 가 인용을 검사한다(`pnpm test:hooks` — CI).

---

## 웹 장부 번호 적용표

웹 장부의 C 번호를 앱에서 어떻게 읽는지 정한다. 표에 없는 새 C 번호는 웹 장부를 고치는 PR 에서 이 표에 한 줄 더한다.

| 갈래      | 뜻                                                                                |
| --------- | --------------------------------------------------------------------------------- |
| 그대로    | 웹 기준이 앱에도 똑같이 걸린다. 번호만 보고 웹 장부를 읽는다                      |
| 바꿔 읽기 | 뜻은 같고 앱의 말로 지킨다. 바꿔 읽는 법을 아래에 한 줄로 둔다                    |
| 해당 없음 | 앱에 그 도구 · 화면이 없어 걸리지 않는다. 그 도구 · 화면을 들이면 그대로 적용한다 |

**그대로**

- 타입: C-01 · C-02 · C-03 · C-04 · C-05 · C-39 · C-40 (같은 린트 `teamRules` 가 앱에도 걸린다)
- 배치 · 구조: C-06 · C-07 · C-08 · C-09 · C-10 · C-41 · C-54
- 컴포넌트: C-13 · C-19 · C-20 · C-55 · C-66
- API · 상태: C-26 · C-27 · C-28 · C-51 · C-53
- 시험: C-33 · C-34 · C-35 · C-44 · C-45 · C-46 · C-47 · C-48 · C-49 — 시험 도구는 M-14

**바꿔 읽기**

| 번호 | 앱에서                                                                                                                                                                                                                                                                                                                                                       |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| C-12 | 환경 값은 `@/lib/env` 대신 `@/lib/config` 에서만 꺼낸다. 그 파일 안에서 `process.env.EXPO_PUBLIC_X` 를 점 표기 그대로 읽는다 — Expo 는 점 표기만 값으로 바꿔 넣는다. 구조 분해 · 변수 키는 `eslint-config-expo` 의 `expo/no-env-var-destructuring` · `expo/no-dynamic-env-var` 가 막고, 읽는 자리(`@/lib/config` 밖에서 읽지 않기)는 기계가 없어 리뷰로 본다 |
| C-18 | 허용 목록(외부 이벤트 구독 · 타이머 등)은 그대로다. 앱의 구독은 뒤로 가기(`BackHandler`) · `AppState` 같은 것이다. 웹 전용 줄(`redirect()` · proxy · 쿼리 캐시 구독)은 해당 없음                                                                                                                                                                             |
| C-21 | 그대로다. 다만 `App.tsx` 는 Expo 가 부르는 진입 파일이라 default export                                                                                                                                                                                                                                                                                      |
| C-38 | 폴더 · 파일은 컴포넌트 · 훅 파일도 kebab-case 다(`web-view-shell.tsx` 의 `WebViewShell`, `use-back-press.ts`) — Expo 기본 템플릿 · 문서와 같게. `StyleSheet.create` 결과는 `styles`                                                                                                                                                                          |
| C-42 | 누르는 것은 `Pressable` 등 누를 수 있는 컴포넌트에 `role` 을 준다. 글자 없는 아이콘 버튼은 `aria-label`. 자세히는 M-12                                                                                                                                                                                                                                       |
| C-43 | 바뀌는 안내를 화면을 안 보고도 알게 하는 것은 그대로다. 웹 말(`focus-visible` · `<label>` · `aria-live`)은 RN 접근성 props 로 바꿔 지킨다(M-12)                                                                                                                                                                                                              |
| C-25 | 실패는 사용자에게 닿게 한다는 뜻은 그대로다. 셸은 화면 · 문구를 만들지 않으니(M-01) 셸의 실패 안내가 필요하면 웹에 알려 웹이 띄운다(M-09) — 안내 문구가 PRD · 시안에 정해지기 전까지는 개발 로그로 남기고 그 자리에 이유를 적는다. RN 화면의 실패는 그 화면이 그린다(M-13). React Query 를 쓰는 화면은 웹 C-25 그대로                                        |
| C-52 | 서버 API 는 앱의 `@/lib/api` 로만 부른다 — 앱에서 서버를 처음 부르는 PR 이 `src/lib/api` 를 만든다. "React Query 의 `signal` 을 넘긴다"는 React Query 를 쓰는 화면에서만(M-13)                                                                                                                                                                               |
| C-56 | RN 으로 그리는 화면(M-01)의 색 · 글자 · 그림자는 Tailwind 클래스 대신 `@checkout/shared` 의 `designTokens` 에서 꺼낸다(M-11). 셸이 웹뷰 바탕에 맞추는 색처럼 화면이 아닌 값은 이름 붙은 상수(C-54)                                                                                                                                                           |

**해당 없음**

- Next 라우트 · 웹 화면: C-11 · C-14 · C-22 · C-65 · C-67 · C-68
- React Query · 조회 경계: C-16 · C-17 · C-23 · C-24 — 앱 확장 밖의 RN 화면이 React Query 를 들이면 그대로 적용한다(M-13)
- Tailwind · 웹 공용 컴포넌트: C-30 · C-57 · C-58 · C-59 · C-60 · C-61 · C-62
- 웹 시험 도구: C-36(Testing Library 셀렉터 — RNTL 을 들이면 그대로) · C-37(Playwright)
- 날짜: C-64 — 앱이 날짜를 다루게 되면 그대로

## 앱이 맡는 것

### M-01 화면은 웹에서 만든다. 네이티브(RN)로 그리려면 결정 기록에 근거와 사유를 적는다 · `글`

- 기준: 사용자가 보는 화면은 웹(`apps/web`)에서 만들고 앱은 웹뷰로 띄운다. 앱에 들어가는 것은 웹뷰 설정, 네이티브만 할 수 있는 기능, 웹과 주고받는 메시지다.
  웹뷰 대신 RN 으로 그리는 화면은 결정 기록(`docs/decisions/`)에 다섯 가지를 적는다 — ① 근거: 웹뷰로는 왜 안 되거나 모자란지(예: OS 공유 확장에 새 웹뷰를 둘 때 필요한 인증 · 공유 입력 · 닫기 계약과 로딩 비용 — 결정 기록 0026) ② 결정 사유: 다른 안(웹뷰 · 네이티브 코드 · 라이브러리)과 견주어 RN 을 고른 이유 ③ 필요 사유: 이 화면이 없으면 무엇을 못 하는지 ④ 두 벌 관리: 웹에도 같은 화면 · 같은 모양이 있으면 문구 · 시안이 바뀔 때 두 곳을 어떻게 같이 맞추는지 ⑤ 다시 열 조건: 무엇이 바뀌면(예: OS 제약이 풀림) 웹뷰로 되돌릴지 다시 보는지.
  RN 으로 그리는 것은 팀이 정한다 — 결정 기록은 상태 `제안` 으로 올리고, 팀 리뷰에서 `확정` 된 뒤에 그 RN 화면 PR 을 병합한다. 확정 전에 구현해 보는 것은 된다.
  RN 화면도 문구 · 모양은 시안이 정본이다.
- 왜: 웹뷰 셸은 화면을 한 벌(웹)로 만들려고 고른 구조다(결정 기록 0019). 이유 없이 RN 화면이 늘면 같은 화면을 두 벌로 고치게 된다. 반대로 네이티브가 꼭 필요한 자리를 규칙으로 막으면 기능이 늘 때마다 예외를 더하게 된다 — 조건(근거와 사유)으로 열고, 여는지는 팀이 정한다. 두 벌 관리와 다시 열 조건을 처음에 적어 두지 않으면 웹과 앱 화면이 조용히 갈라지고, 제약이 풀려도 RN 화면이 그대로 남는다.

## 자리 · 이름

### M-02 자리 — 기능은 `src/features`, 기반은 `src/lib`, 네이티브 소스는 `modules/`, config plugin 은 `plugins/` · `예시`

- 기준:
  - `src/features/<기능>/` — 그 기능의 컴포넌트 · 훅 · 순수 함수(`utils.ts` 하나와 `utils.test.ts`, C-07) · 서버 호출(C-26).
  - `src/lib/` — 기능이 기대지만 소유하지 않는 기반(환경 값 · 네이티브 모듈 감싸기 등). 두 기능 이상이 실제로 쓰면 올린다(C-06).
  - `modules/<kebab-이름>/` — 네이티브 소스. 로컬 Expo 모듈(`npx create-expo-module@latest --local`)과, 모듈로 만들 수 없는 확장 타깃의 소스(Swift · Kotlin · plist · entitlements)를 진짜 파일로 둔다(M-05). JS 쪽은 `src/lib/` 에서 감싸 부른다.
  - `plugins/with-<무엇>.js` — config plugin. 설정 바꾸기와 `modules/` 의 소스를 붙이는 일(복사 · 타깃 연결)만 한다(M-04).
  - `src` 밖 — Expo · Metro 가 부르는 진입 · 설정 파일(`index.ts` · `App.tsx` · `app.json` · `eas.json` · `metro.config.js`). 셸이 부르는 코드는 두지 않는다.
- 왜: 리뷰 때 바뀐 파일의 자리로 어느 장을 볼지 정해진다. 네이티브 소스가 `plugins/` 안의 문자열로 흩어지면 어디에 무슨 네이티브 코드가 있는지 찾을 수 없다. 공개 운영 앱(Bluesky `social-app`)도 `modules/` 에 로컬 모듈과 확장 소스를, `plugins/` 에 붙이는 코드를 둔다.
- 예시: `apps/mobile/modules/webview-cookies/` + `apps/mobile/src/lib/webview-cookies.ts`(모듈 감싸기) · `apps/mobile/src/features/shell/`

### M-03 플랫폼 차이가 몇 줄이면 `Platform.OS`, 파일 대부분이 다르면 `.ios` · `.android` 파일로 나눈다 · `글`

- 기준: 한두 갈래의 값 · 분기는 `Platform.OS` 로 쓴다. 파일 대부분이 플랫폼마다 다르면 `<이름>.ios.ts` · `<이름>.android.ts`(한쪽만 다르면 `<이름>.ts` + `<이름>.android.ts`) 짝으로 나누고, 가져오는 쪽은 확장자 없이 `@/…/<이름>` 으로 가져온다. 짝이 같이 따를 타입은 한 파일에 두고 양쪽이 가리킨다.
  `require()` 로 플랫폼마다 다른 파일을 조건부로 가져오지 않는다.
- 왜: React Native 문서가 이렇게 가른다("Platform-specific code"). 파일 짝은 번들러가 고르니 다른 플랫폼 코드가 번들에 안 들어간다. 짝의 모양이 어긋나면 한쪽 플랫폼에서만 깨지므로 타입 하나로 묶는다.

## 네이티브 경계

### M-04 `ios/` · `android/` 는 생성물이다. config plugin 은 설정만 바꾼다 · `글`

- 기준: `ios/` · `android/` 는 `expo prebuild` 가 만드는 생성물이라 손으로 만들거나 고치지 않는다. 네이티브 설정은 앱 설정(`app.json`, M-06 뒤로는 `app.config.ts`)과 config plugin 으로 한다.
  config plugin 은 Expo 가 주는 기본 mod(`withInfoPlist` · `withEntitlementsPlist` · `withAndroidManifest` · `withGradleProperties` 등)로 설정 값을 바꾼다. dangerous mod 는 기본 mod 로 안 되는 일 — `modules/` 의 파일을 복사하거나 확장 타깃을 연결하는 일 — 에만 쓰고, 정규식으로 생성 파일을 고치지 않는다.
  config plugin 의 실행 순서에 기대면(다른 plugin 이 만든 것을 고침) 그 자리에 주석으로 적는다.
- 왜: 생성물을 고친 것은 다음 prebuild 에서 사라진다. Expo 문서는 dangerous mod 를 "기본 mod 가 없을 때만", 직접 소스를 고치는 것은 "잘 합쳐지지 않고", 여러 번 돌려 결과가 같다는 보장이 드물다고 적는다(Expo "Dangerous mods" · "Plugin development"). SDK 를 올릴 때 덜 깨지는 쪽이 기본 mod 다.

### M-05 네이티브 코드는 진짜 소스 파일로 둔다 — 문자열로 만들어 넣지 않는다 · `예시`

- 기준: 기기 기능은 로컬 Expo 모듈로 만든다(`modules/`, M-02). 모듈로 만들 수 없는 것(iOS 확장 타깃 · Android Activity 등)은 소스 파일을 `modules/` 에 두고 config plugin 이 복사 · 연결한다.
  라이브러리가 소스 템플릿을 소유하면 `pnpm patch` 로 그 템플릿의 실제 소스 차이를 버전 관리할 수 있다. 패치는 정확한 라이브러리 버전에 묶고, 업데이트 때 적용 여부와 변경된 동작을 다시 확인한다(결정 기록 0026).
  config plugin 안에서 Kotlin · Swift · Objective-C · Java 코드를 문자열로 만들거나, 생성된 네이티브 파일에 코드를 끼워 넣지 않는다.
  JS 에서 모듈은 `requireOptionalNativeModule` 로 불러 없는 곳(다른 플랫폼 · Expo Go)에서는 null 로 받고, 감싸는 함수 하나(`src/lib/`)로만 부른다.
- 왜: 문자열로 넣은 코드는 컴파일러 · 린트 · IDE 가 읽지 못해 틀려도 빌드해 실행해 봐야 안다. 진짜 파일이면 Xcode · Android Studio 가 읽고 컴파일러가 잡는다. Expo 문서는 로컬 모듈을 "recommended way" 로 안내하고, 공개 운영 앱(Bluesky)도 공유 확장 소스를 파일로 두고 plugin 은 복사만 한다.
- 예시: `apps/mobile/modules/webview-cookies/android/…/WebViewCookiesModule.kt` · `apps/mobile/src/lib/webview-cookies.ts`

### M-06 번들 ID 에서 나오는 값은 앱 설정 한 곳에서 계산한다 · `글`

- 기준: 번들 ID · 패키지 이름에서 나오는 값(App Group · 키체인 접근 그룹 · URL 스킴 등)이 두 곳 이상(앱 설정 · entitlements · JS)에 들어가면, `app.config.ts` 에서 번들 ID 로부터 계산하고 `extra` 로 내보낸다. JS 는 `Constants.expoConfig` 로 읽고 같은 값을 글자로 다시 적지 않는다.
  그런 값이 처음 생기는 PR 에서 `app.json` 을 `app.config.ts` 로 옮긴다.
- 왜: 같은 값을 여러 곳에 글자로 적으면 번들 ID 를 바꿀 때(시험용 임시 번들 · 환경별 앱) 한 곳만 바뀌고, 세션 공유처럼 조용히 깨진다(#328 리뷰에서 키체인 접근 그룹). Expo 문서도 설정은 `app.config.ts` 에서 계산하고 런타임에는 `Constants.expoConfig` 로 읽으라고 한다("Configuration" · "App variants").

### M-07 라이브러리는 RN 코어 → Expo SDK → 서드파티 순서로 고르고, `npx expo install` 로 넣는다 · `글`

- 기준: 새 라이브러리는 이 순서로 찾는다. 서드파티는 React Native Directory 에서 Expo Go 지원 여부를 본다. 들이기 전에 결정 기록을 쓴다(C-41).
  설치는 `apps/mobile` 에서 `npx expo install <패키지>` 로만 한다. `expo install` 이 PATH 의 `pnpm` 을 불러 `pnpm -v` 가 루트 `packageManager`(10.x)와 다르면 실패한다 — `corepack enable` 등으로 맞춘다. 그래도 못 쓰면 Expo 가 고른 버전 그대로 `corepack pnpm --filter @checkout/mobile add` 로 넣고 PR 리뷰 포인트에 적는다.
  네이티브 코드가 있는 라이브러리를 넣거나 · 앱 설정이나 config plugin 을 바꾸거나 · Expo SDK 를 올리면 다시 빌드해야 한다(Expo Go 로는 못 띄울 수 있다). PR 템플릿의 "네이티브 빌드 필요" 칸에 표시한다.
  Expo API 는 `package.json` 의 `expo` 메이저 버전 문서(`https://docs.expo.dev/versions/v<메이저>.0.0/`)를 본다.
- 왜: Expo CLI 가 SDK 와 맞는 버전을 고른다(Expo "Using libraries"). 다시 빌드해야 하는 PR 은 JS 만 받아서는 확인할 수 없고, Windows 를 쓰는 팀원은 iOS 를 직접 빌드하지 못해 리뷰어가 처음부터 알아야 한다.

## 런타임 경계

### M-08 웹뷰 안에서는 우리 웹과 정해 둔 출처만 연다 — 출처는 정확히 비교하고, 보안 기본값은 바꾸지 않는다 · `예시`

- 기준: 웹뷰 안에서 여는 출처는 우리 웹과, 웹뷰 안에서 끝나야 하는 곳(카카오 로그인 화면 등)만 목록으로 두고, 이동할 주소를 `URL` 로 파싱해 `origin`(또는 `hostname`)을 같은지로 비교한다. 문자열 포함 · 앞부분 비교로 판정하지 않고, 파싱이 실패하면 막는다. 그 밖의 http(s) 는 브라우저로(카카오톡 링크처럼 다른 앱이 받아야 하는 주소는 OS 로), 다른 앱 스킴은 OS 로 넘긴다. `javascript:` · `data:` · `file:` 은 어디로도 열지 않는다(C-53).
  Android 는 첫 로드에서 `onShouldStartLoadWithRequest` 를 부르지 않으니 첫 주소(`source`)는 앱 설정 값만 쓴다.
  웹뷰 보안 기본값(`setSupportMultipleWindows` · `mixedContentMode` · `allowFileAccess` 등)은 바꾸지 않는다. 바꿔야 하면 결정 기록을 쓴다.
  웹뷰에 넣는 스크립트(`injectedJavaScript*` · `injectJavaScript`)에 토큰 · 비밀을 담지 않는다 — 웹뷰 안의 모든 프레임이 읽을 수 있다.
- 왜: react-native-webview 문서는 허용 목록은 앱이 직접 판정하라고 하고, 주입 객체는 모든 프레임에서 읽힌다고, `setSupportMultipleWindows={false}` 는 UXSS(CVE-2020-6506)에 노출된다고 적는다. OWASP MASVS-PLATFORM-2 도 웹뷰로 네이티브 기능이 새지 않게 하라고 한다.
- 예시: `apps/mobile/src/features/shell/utils.ts` 의 `toNavigationTarget`(출처 정확 비교 · 파싱 실패 막음) — 셸은 다른 앱 주소를 OS 보다 먼저 판정하려고 `originWhitelist={['*']}` 로 두고 모든 판정을 이 함수에 맡긴다.

### M-09 웹 ↔ 앱 메시지는 출처와 스키마로 거른 뒤에만 쓰고, 더하기만 한다 · `예시`

- 기준: 메시지 형식은 `packages/shared` 의 `app-bridge.ts` 한 곳에서 정의한다(결정 기록 0020). 웹이 보낸 메시지는 보낸 주소(`nativeEvent.url`)의 출처와 스키마를 확인한 뒤에만 처리한다.
  메시지 하나는 일 하나다. 메시지는 더하기만 하고, 옛 앱이 모르는 메시지를 받아도 깨지지 않게 둔다(앱 버전은 사용자 에이전트로 웹이 안다, 결정 기록 0021). 새 메시지가 필요하면 만들기 전에 사람에게 묻는다.
- 왜: `onMessage` 는 어느 프레임이 보냈는지 알려 주지 않는다 — 웹뷰 안의 다른 출처(임베드 · 카카오 화면)도 보낼 수 있다. 브리지로 여는 네이티브 기능이 많을수록 웹 쪽 결함이 앱 권한으로 번진다(MASVS-PLATFORM-2).
- 예시: `apps/mobile/src/features/shell/utils.ts` 의 `handleWebMessage` · `packages/shared/src/app-bridge.ts`

### M-10 JS 진입점을 더할 때는 앱과 무엇을 같이 쓰는지와 막는 방법을 결정 기록에 적는다 · `글`

- 기준: 셸 밖에서 JS 가 도는 진입점(앱 확장 · 별도 Activity · 헤드리스 태스크 · 푸시 백그라운드 처리 등)을 더하는 결정 기록에는 세 가지를 적는다 — ① 앱과 같은 JS 런타임을 쓰는지 ② 같이 불리는 것(뒤로 가기 구독 · 생명주기 · `AppState` · 모듈 전역 값) ③ 그것을 어떻게 막는지. RN 을 띄우지 않는 네이티브 방식도 다른 안으로 같이 적는다.
- 왜: 같은 런타임을 쓰는 화면은 앱의 구독 · 생명주기와 하나로 묶여, 한쪽을 닫으면 다른 쪽이 같이 망가질 수 있다(#328 리뷰). 공식 문서에 정해진 답이 없어서 진입점마다 판단을 남겨야 다음 사람이 같은 실수를 하지 않는다. 공개 운영 앱(Bluesky · Expensify)은 공유 확장을 RN 없이 네이티브로 만든다.

## RN 화면

M-01 에 따라 RN 으로 그리는 화면에만 걸린다.

### M-11 색 · 글자 · 그림자는 `designTokens` 에서 꺼낸다 · `예시`

- 기준: 색 · 글자 · 그림자는 `@checkout/shared` 의 `designTokens`(웹 토큰과 같은 JSON 에서 만든 생성 파일)에서 꺼내고, 토큰 값을 손으로 옮겨 적지 않는다(결정 기록 0028).
  간격 · 반경 · 크기는 이름이 곧 값이라 숫자로 바로 쓴다(`padding: 16`). 토큰 단계(`designTokens.spacing` · `radius` · `dimension`)에 있는 값만 쓴다.
  시안에는 있는데 토큰에 없는 값은 웹과 같이 `⚠️ C-56 예외: <시안 토큰 이름>(<값>)` 주석과 함께 쓰고, 디자인 파트에 토큰 추가를 요청한다. 토큰이 생기면 예외를 지운다.
  스타일은 `StyleSheet.create` 로 파일 아래에 `styles` 로 둔다. 값에 따라 바뀌는 것만 인라인으로 덧붙인다.
- 왜: Figma 토큰이 바뀌면 명령 한 번으로 웹과 앱이 같이 바뀐다. 손으로 옮긴 값은 어긋나도 알려 주는 것이 없다.
- 예시: `packages/shared/src/design-tokens.ts`

### M-12 접근성은 `role` · `aria-*` 로 주고, 글자 크기는 시스템 설정을 따른다 · `글`

- 기준: 누르는 것 · 제목 · 상태는 RN 의 `role` · `aria-label` · `aria-*` 계열 props 로 준다(웹 C-42 · C-43 과 같은 말). 이름이 다른 값은 RN 문서를 따른다(`heading` · `img` · `slider`). `accessibilityRole` · `accessibilityLabel` 계열과 섞지 않는다.
  RN 이 `aria-*` 를 바꿔 넘기지 않는 자리는 `accessibility*` 를 그대로 쓰고 그 자리에 이유를 적는다. 바꾸는 곳은 JS 쪽뿐이고 네이티브는 `accessibility*` 만 읽는다. RN 0.88 에서 이런 자리는 `Text` 의 `aria-live`(→ `accessibilityLiveRegion`, `Text` 는 `aria-live` 를 바꾸지 않는다)와 `ActivityIndicator` 의 `aria-label`(→ `accessibilityLabel`, props 를 `View` 가 아니라 네이티브 컴포넌트에 그대로 넘긴다)이다.
  글자는 시스템 글자 크기 배율을 따른다(`allowFontScaling` 기본값). 끄거나 상한(`maxFontSizeMultiplier`)을 두면 그 자리에 이유를 적는다.
- 왜: RN 문서는 두 계열을 나란히 두고 `role` 이 `accessibilityRole` 보다 먼저 적용된다고 적는다. 웹과 같은 말을 쓰면 웹 기준을 그대로 읽을 수 있다. 시스템 글자 크기를 끄면 큰 글자를 쓰는 사람이 못 읽는다 — 끄는 건 iOS 앱 확장에서 배율을 못 읽는 경우처럼 이유가 있을 때만이다.

### M-13 앱 확장 안의 RN 화면은 React Query 없이 리듀서 + 직접 호출로 둘 수 있다 · `글`

- 기준: OS 가 띄우는 앱 확장 안의 화면(공유 시트 등)은 React Query 없이 상태를 리듀서로 들고 `@/lib/api`(C-52)를 직접 부른다. 상태 전이(리듀서)는 기능 `utils.ts` 의 순수 함수로 두고 시험한다(C-07 · C-44). 실패는 화면에 닿게 한다.
  본앱 안의 RN 화면이 서버 상태를 다루게 되면 React Query 를 결정 기록과 함께 들이고(C-41), 웹 C-16 · C-17 · C-23 · C-24 · C-25 를 그대로 따른다.
- 왜: 앱 확장은 짧게 떠서 요청 몇 개를 보내고 닫히고, 메모리 한도가 작다(React Native 문서 "App extensions" — 공유 확장 120MB, 디버그 빌드는 더 쉽게 넘는다). 캐시 · 다시 받기 · 화면 사이 공유 같은 React Query 의 장점이 거의 없다. 본앱은 사정이 웹과 같다.

## 시험 · 확인

### M-14 앱 시험은 Jest(`jest-expo` + React Native Testing Library)로 한다 — 상태가 여럿인 RN 화면은 상태별로 시험한다 · `글`

- 기준: 앱(`apps/mobile`)의 시험 러너는 Jest + `jest-expo` 프리셋, 컴포넌트 시험은 React Native Testing Library 다. 웹은 Vitest 그대로다.
  층을 고르는 기준은 웹과 같다(C-44). 순수 함수 · 상태 전이는 단위, 상태가 여럿인 RN 화면(로딩 · 실패 · 한도 · 꺼진 칸 등)은 상태마다 그려지는 것을 컴포넌트 시험으로 본다. 네이티브 모듈은 `mocks/<모듈 이름>.ts` 로 흉내 낸다(Expo "Mocking native modules").
  셀렉터는 RNTL 을 들이면 웹 C-36 을 그대로 따른다.
  러너를 바꾸기 전까지(위반 목록 M-14) 새 시험은 지금 러너(Vitest, node 환경)로 `src/**/*.test.ts` 에 쓰고, RN 컴포넌트 시험은 러너를 바꾼 뒤에 더한다.
- 왜: Expo 공식 안내는 `jest-expo` + RNTL 이고, Vitest 로 RN 컴포넌트를 시험하는 도구는 beta 이며 우리 RN 버전을 검증하지 않는다. 공개 운영 앱(Bluesky · Expensify)도 앱은 Jest + RNTL 이다. 순수 함수 시험만으로는 "확인 중에 메모 칸이 꺼진 모양이 아님" 같은 화면 차이를 못 잡았다(#328 리뷰).

### M-15 앱을 바꾼 PR 은 iOS · Android 둘 다 확인한 표를 붙인다 · `글`

- 기준: 앱 동작을 바꾼 PR 은 iOS · Android 를 시뮬레이터 · 에뮬레이터나 실기기에서 확인하고, 무엇을 어디서 봤는지 표로 적는다(기기 · OS 버전 · 개발 빌드인지 Expo Go 인지). 한쪽만 봤으면 못 본 쪽과 이유를 적는다.
  웹뷰 동작에 영향이 있으면(사용자 에이전트 · 쿠키 · 안전 영역 · 키보드 · 브리지) 휴대폰 브라우저(iPhone Safari · Android Chrome)도 같이 본다.
- 왜: 같은 코드가 플랫폼마다 다르게 돈다 — 글자 배율(iOS 앱 확장, M-12) · 웹뷰 쿠키를 디스크에 쓰는 시점(Android, #337)처럼 한쪽에서만 어긋나는 것을 실제로 겪었다. 공개 운영 앱(Expensify)도 PR 템플릿에 Android · iOS 네이티브와 휴대폰 브라우저 칸을 둔다.

## 새 네이티브 기능

### M-16 새 네이티브 기능을 들이는 결정 기록은 여섯 질문에 답한다 · `글`

- 기준: 푸시 · 딥링크 · 사진 · 위젯처럼 새 네이티브 기능을 들이는 결정 기록(C-41)은 아래 여섯 가지를 답한다. 답이 "해당 없음"이면 그렇게 적는다.
  1. 넣는 방법 — RN 코어 · Expo SDK · 서드파티 · 로컬 모듈 · 확장 타깃 중 무엇이고 왜인지(M-05 · M-07)
  2. 권한 — 무엇을 언제 묻는지. 그 기능을 쓰는 순간에 묻고, 앱을 켜자마자 묻지 않는다(Apple HIG "Privacy" · Android 13 알림 권한)
  3. 런타임 — JS 진입점이 늘어나는지(M-10)
  4. 저장 — 무엇을 어디에 두는지. 토큰 · 비밀은 키체인 · Keystore 에 두고 로그에 남기지 않는다(MASVS-STORAGE-1)
  5. 웹과의 관계 — 브리지 메시지가 더 필요한지(M-09), 웹 · 휴대폰 브라우저에서는 어떻게 보이는지
  6. 빌드 · 확인 — 다시 빌드가 필요한지(M-07), 두 플랫폼에서 무엇을 확인하는지(M-15)
- 왜: 어떤 네이티브 기능이 붙을지 미리 알 수 없어 기능별 기준을 지금 쓰면 틀린다. 대신 들일 때 답할 질문을 정해 두면, 기능마다 같은 깊이로 판단하고 그 답이 그 기능의 기준이 된다. 답이 여러 기능에서 반복되면 그때 번호로 올린다.

## 정하지 않은 것

정해지기 전에는 옆 코드의 모양을 따르고 새로 정하지 않는다.

- OTA 업데이트(`eas update`)와 런타임 버전 정책 — 들일 때 결정 기록으로 정한다.
- 앱 E2E(Maestro 등) — 앱 흐름이 늘면 정한다.

## 결번 — 어디로 갔나

번호는 다시 쓰지 않는다. 지금 결번은 없다 — 생기면 웹 장부 결번 표와 같은 모양(번호 · 처리 · 지금 자리)으로 둔다.
