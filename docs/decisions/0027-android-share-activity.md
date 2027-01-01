# 0027 안드로이드 공유 시트는 창이 투명한 Activity 에 iOS 와 같은 React Native 화면을 띄운다

- 상태: 확정
- 날짜: 2026-12-18
- 정한 곳: 이슈 #326, PR #328

## 정한 것

- 안드로이드에서도 공유하기로 CheckOut 을 고르면 앱으로 넘어가지 않고, 공유한 앱 위에 뜬 시트에서 바로 담는다(iOS 0026 과 같은 경험).
- `apps/mobile/modules/share-activity/android/ShareActivity.kt` 에 실제 소스를 두고, 로컬 config plugin(`apps/mobile/plugins/with-android-share-activity.js`)은 수정 없이 복사하고 매니페스트 · 테마만 연결한다. 창이 투명한 `ShareActivity` 가 SEND `text/plain` 을 받으며 새 라이브러리는 없다.
- 클래스의 고정 패키지는 `dev.checkout.share` 다. 운영 · dev 앱 패키지와 독립적이며 매니페스트에는 전체 클래스 이름을 쓴다. Expo 58.1.2 의 `ReactActivityDelegateWrapper(activity, delegate)` 생성자를 써 앱 패키지의 `BuildConfig` 를 참조하지 않는다. 설치된 Expo 소스에서 기존 세 인자 생성자의 `isNewArchitectureEnabled` 는 사용되지 않고, 두 인자 생성자가 같은 delegate 로 위임하는 것을 확인했다.
- 시트 안 화면은 iOS 와 같은 `ShareSheet` 를 앱 번들에 `shareExtension` 이름으로 등록해 쓴다. 딤과 아래 시트 틀만 안드로이드 전용이다(`components/android-share-sheet.tsx`).
- 닫기는 `BackHandler.exitApp()` → ShareActivity 가 `finish()`, 앱 열기는 `Linking.openURL('<스킴>:///')` 다(`share-host.android.ts`, 스킴은 운영 `checkoutapp` · dev 앱 `checkoutapp-dev`). iOS 는 같은 이름의 `share-host.ts` 가 expo-share-extension 을 부른다.
- 앱 세션(0025)은 앱과 같은 프로세스라 `expo-secure-store` 항목을 그대로 쓴다.

## 왜

- 흐름 코어 · 앱 세션 · 화면을 iOS 와 그대로 같이 써서, 시안이 오면 한 번만 고친다.
- Expo 공식 `expo-sharing` 은 SDK 58 에서 안드로이드 공유 받기를 지원하지만 실험 기능이고 앱을 여는 방식이라 iOS 와 경험이 갈린다.
- 12/18 에뮬레이터(Pixel 8 · Android 16)에서 확인: Chrome 공유 목록에 CheckOut 이 뜨고, 세션 없음 · 담기 · 저절로 닫힘 · 이미 담음 · 링크 없음 · 닫기(버튼 · 머리 · 바깥 · 뒤로 가기) · 앱 열기 · 앱 강제 종료 뒤 세션 유지가 iOS 와 같게 동작했다.

## 버린 안

- RN 없이 Kotlin 네이티브 화면 — 앱 JS 런타임의 뒤로 가기 · 생명주기 간섭을 피할 수 있다. 대신 화면 · 상태 전이 · 세션 재발급 · API 오류 처리를 Kotlin 에도 구현하고 iOS 와 각각 유지해야 한다. 현재 검증된 RN 화면과 로직을 공유하는 쪽을 유지한다. 네이티브 안의 성능을 실측한 것은 아니다.
- 투명 Activity 안에서 새 웹뷰로 웹 화면 띄우기 — 셸을 그대로 재사용하는 것은 아니며 공유 입력 · 닫기 · 앱 열기를 전달할 계약이 추가된다(M-09). 같은 앱 프로세스의 웹뷰는 웹 로그인 저장소를 함께 쓰는 안을 검토할 수 있지만, 세션 만료 · 앱 미기동 · 화면 분할 상태에서의 동작은 검증하지 않았다. 웹 화면을 한 벌로 배포할 수 있는 장점과 원격 페이지 로딩 · 실패 처리 비용을 비교해야 한다. 지금 웹에는 OS 공유 입력으로 시작하는 전용 라우트가 없어, iOS 와 같은 RN 흐름을 유지한다.

- `expo-sharing` 공유 받기 — 공유할 때마다 CheckOut 앱으로 넘어간다(0026 에서 iOS 를 버린 이유와 같다).
- 서드파티 공유 받기 라이브러리(`expo-share-intent` 등) — 이것도 앱을 여는 방식이고 의존성이 는다.
- iOS 처럼 공유 화면만 따로 번들하기 — 안드로이드는 따로 React Native 를 띄우는 네이티브 코드가 늘어난다. 같은 앱 프로세스라 iOS 확장 같은 메모리 한도도 없다.

## 두 벌 관리

웹 `SaveLinkSheet` · `SaveLinkForm` 과 겹치는 링크 담기 · 메모 · 동의 안내는 0026 의 두 벌 관리 절차를 따른다. iOS · Android 는 `ShareSheet` 와 `share-messages.ts` 를 공유하고 플랫폼별 틀만 따로 둔다. 문구 · 시안을 고치는 작성자는 웹과 두 OS 를 함께 확인하고, RN 변경은 앱 빌드 배포에 포함한다.

## 알아 둘 것

- 앱과 시트는 모듈 전역 값도 공유한다. `app-session.ts` 의 `reissuing` 은 재발급 요청을 하나로 묶고, 저장소는 같은 `expo-secure-store` 항목이다. 화면의 상태는 각 `useShareFlow` 인스턴스의 리듀서로 분리한다. 저장 결과를 앱 웹뷰에 곧바로 전달하는 새 브리지나 전역 화면 상태는 더하지 않는다.

- ShareActivity 는 앱(MainActivity)과 같은 JS 런타임을 쓴다. 앱이 켜져 있으면 바로 뜨고, 꺼져 있으면 앱 번들 전체를 불러온 뒤 시트만 그린다. 개발 중에 JS 를 고치면 앱을 강제 종료하고 다시 공유해야 실린다.
- 런타임이 같아서 시트가 떠 있는 동안 앱 쪽에도 같은 신호가 간다(12/24 PR #328 리뷰 — 실기기에서 드러났고 에뮬레이터 Android 16 에서 고친 것을 확인했다).
  - 뒤로 가기(`BackHandler`): 받는 곳 목록이 하나이고 나중에 등록한 쪽이 먼저 받는다. 시트와 토스트는 떠 있는 동안 늘 받아 앱으로 넘기지 않고(`use-back-press.ts`), 앱(`WebViewShell`)은 켜질 때 한 번만 등록한다. 어느 한쪽이라도 어기면 시트는 그대로이고 앱의 웹뷰가 뒤로 간다.
  - 화면이 끝났다는 신호(`onHostDestroy`): 앱의 웹뷰도 받아서 스스로 없어진다(앱을 다시 열면 흰 화면). `ShareActivity` 는 이 신호를 보내지 않고 시트 화면만 내린다.
  - '지금 화면'(`onHostResume` · `onHostPause`): 화면 분할로 앱이 옆에 떠 있을 때 시트가 이 자리를 가져가면, 앱이 멈추는 순간 React Native 가 앱을 죽인다. 그때는 자리를 앱에 두고 뒤로 가기의 기본 동작만 시트가 받는다.
  - `AppState`: 시트가 뜨면 뒤에 있는 앱도 `active` 를 받아 웹에 `APP_ACTIVE`(0020)를 보낸다. 웹은 이 신호를 카카오톡 로그인 중과 저장물 · 동의 상태를 다시 받을 때(#519) 쓴다. 시트가 뜰 때 온 신호는 담기 전이라, 새 값은 담은 뒤 앱으로 돌아올 때 오는 신호로 받는다.
- 시트가 끝난 뒤에도 앱이 다시 앞으로 올 때까지 React Native 의 '지금 화면'(`currentActivity`)은 끝난 `ShareActivity` 다. 문제가 없어 그대로 둔다(12/24 PR #328 리뷰, 에뮬레이터 Android 16 에서 확인).
  - 이 자리만 비우는 방법이 없다. `onHostDestroy` 는 앱의 웹뷰까지 없애고, `onHostResume` 에 앱을 넘기면 앱이 켜졌다는 신호가 간다.
  - 메모리: 마지막 시트 하나만 남고 앱을 열면 풀린다(시트를 세 번 열고 닫은 뒤 1개, 앱을 다시 연 뒤 0개).
  - 링크: `Linking.getInitialURL()` 은 '지금 화면'이 링크로 열렸을 때만 그 주소를 줘서, 공유한 글을 읽지 않는다. 이것을 부르는 `WebViewShell` 은 `SafeAreaProvider` 가 여백을 받은 뒤에 그려지고, 그때는 '지금 화면'이 이미 앱이다. 꺼진 앱을 [보러가기]로 7번 열어 모두 맞는 화면이 나왔다.
  - 그래서 `App.tsx` 의 `SafeAreaProvider` 에 `initialMetrics` 를 주지 않는다. 주면 `WebViewShell` 이 먼저 그려져, 5번 중 2번이 갈 화면을 읽지 못하고 첫 화면으로 열렸다.
- 시트는 자기 task 에 뜨고(`taskAffinity=""`) 최근 앱 목록에 남지 않으며, 다른 화면에 가려지면 시스템이 끝낸다(`noHistory`). 그래서 [앱 열기] 뒤에 따로 닫지 않는다 — 앱이 앞에 온 뒤 `exitApp()` 을 부르면 뒤로 가기가 앱 쪽으로 가서, 시트가 뒤에 남았다가 앱에서 뒤로 가기 때 다시 떴다(12/18 에뮬레이터). 홈으로 나가도 시트가 끝난다.
- 플랫폼 파일(`*.android.ts`)은 짝과 확장자를 같게 둔다. Metro 는 `.android.ts` → `.ts` → `.android.tsx` 순으로 찾아서, 다르면 안드로이드에서도 iOS 파일을 고른다.
- ShareSheet 안의 KeyboardAvoidingView 는 자기가 화면 맨 위에 있다고 보고 계산한다. 그래서 안드로이드 틀이 화면 전체를 기준으로 키보드를 피하고, 시트를 줄인다.
- 시트는 세로로 고정한다. Android 8.0(API 26)만은 창이 투명한 화면의 방향을 고정하면 앱을 죽여서, 매니페스트에 적지 않고 `ShareActivity.kt` 에서 8.0 을 빼고 고정한다. 8.0 에서는 공유한 앱의 방향을 따른다(12/23 에뮬레이터 — 고정하면 시트를 열자마자 죽고, 빼면 뜬다).
- 실기기는 SM-G781N(Android 13)의 Chrome · YouTube 공유로 확인했다(12/24 PR #328 리뷰, 개발 빌드). 다른 제조사 · 버전은 아직 보지 않았고, Android 8.0 은 에뮬레이터에서 시트가 뜨고 닫히는 것까지만 확인했다(12/23).
- `text/plain`(링크 · 글)과 `message/*`(카카오톡 대화 파일, 0037)를 받는다. 이미지 공유는 iOS 와 같이 범위 밖이다.

## 다시 열 조건

웹에 OS 공유 전용 라우트와 인증 · 닫기 · 앱 열기 계약이 갖춰지면 웹뷰 안을 다시 비교한다.
투명 Activity 가 제조사 · OS 버전에서 깨지면, Expo 가 공유한 앱 위에서 받는 공식 방법을 내면 — `expo-sharing` 이나 공식 방법을 다시 본다.
런타임을 같이 써서 앱과 섞이는 문제가 또 나오면 — 시트를 앱과 떼어 띄우는 안을 다시 본다.

관련: 0019(웹뷰 셸) · 0025(앱 전용 세션) · 0026(iOS 공유 확장), C-41
