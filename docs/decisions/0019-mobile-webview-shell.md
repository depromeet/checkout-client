# 0019 앱 셸은 react-native-webview 로 웹을 띄우고, 남의 주소는 expo-web-browser 로 연다

- 상태: 제안
- 날짜: 2026-12-15
- 정한 곳: 12/14 전체 회의(앱 전환 확정) · 이슈 #311

## 정한 것

앱(`apps/mobile`)은 `react-native-webview` 하나로 웹(`EXPO_PUBLIC_WEB_URL`)을 화면 전체에 띄운다. 웹뷰 밖으로 나가는 주소는 셸이 판정해서, 남의 웹 주소는 `expo-web-browser`(iOS SFSafariViewController · Android Custom Tabs)로, 다른 앱 주소는 OS 로 넘긴다. 위 안전 영역은 `react-native-safe-area-context` 로 셸이 비운다.

## 왜

- 화면은 웹이 맡는다(`.claude/rules/mobile.md`, 결정 기록 0011). 웹을 띄울 컴포넌트가 하나 필요하고, `react-native-webview` 는 Expo SDK 58 이 권장 버전(14.0.1)을 정해 두고 Expo Go 에도 들어 있다.
- 원문 · 고객센터 폼 같은 남의 사이트를 웹뷰 안에서 열면 앱이 남의 사이트가 되고 돌아올 길이 없다. 인앱 브라우저는 닫으면 앱으로 돌아오고, Expo 가 제공하는 모듈이라 Expo Go 에서 그대로 돈다.
- 웹 머리줄은 위 안전 영역을 비우지 않는다. 웹뷰를 화면 끝까지 깔면 머리줄이 상태 표시줄 밑으로 들어가서, 셸이 웹뷰를 그 아래부터 둔다. `react-native-safe-area-context` 는 Expo 가 권장하는 안전 영역 모듈이고 Expo Go 에 들어 있다.
- 그래서 웹은 `env(safe-area-inset-top)` 을 쓰지 않는다(로그인 화면에 있던 것도 뺐다). 12/16 실기기 측정(CSS px)에서 위 값이 휴대폰 크롬 · 사파리 0, iPhone 웹뷰 0 인데 Android 웹뷰만 셸이 비운 뒤에도 30 이라, 웹이 쓰면 Android 앱에서만 두 번 비워진다.
- 아래 안전 영역은 웹이 비운다(하단 탭 · CTA 의 `env(safe-area-inset-bottom)`). 같은 측정에서 휴대폰 크롬 · 사파리(주소창 펼침 · 접힘) 0, iPhone 웹뷰 34, Android 웹뷰 48(3버튼 내비게이션)이고 두 웹뷰 모두 화면 끝까지 깔려 있어 그 칸이 홈 바 · 내비게이션 바 뒤에 숨는다.

## 버린 안

- 남의 주소도 웹뷰 안에서 열기 — 앱이 남의 사이트로 바뀌고, 뒤로 가기 · 로그인 쿠키가 섞인다.
- 남의 주소를 OS 기본 브라우저(`Linking.openURL`)로 열기 — 앱을 떠나 사파리 · 크롬으로 가서 돌아오기 어렵다.
- 웹이 모든 화면 머리에 위 안전 영역을 비우기 — 웹 화면 여러 곳을 고쳐야 하고, 모바일 웹(앱이 아닌 브라우저)에서는 필요 없는 일이다.
- React Native 의 `SafeAreaView` — iOS 에서만 동작하고 React Native 가 쓰지 말라고 안내한다.

## 다시 열 조건

- 웹이 모든 화면에서 위 안전 영역을 스스로 비우게 되면(색 있는 머리줄을 상태 표시줄 밑까지 이어야 할 때) 셸의 `paddingTop` 을 뺀다.
- Expo Go 의 Android 는 화면을 내비게이션 바 위에서 끝내서 아래가 두 번 비워져 보인다 — 직접 만든 빌드에서는 생기지 않는다(12/16 확인). 안전 영역은 직접 만든 빌드로 본다.
- 원문을 앱 안에서 보여 주기로 하면(PRD 5절 '앱 안에서 원문 전체 보기' — 지금은 저작권으로 범위 밖) 인앱 브라우저 대신 다른 방식을 본다.

## 알아 둘 것

- 웹뷰 안에 두는 남의 주소는 카카오 로그인(`kauth.kakao.com` · `accounts.kakao.com`)과 애플 로그인(`appleid.apple.com`, #388)뿐이다. 인가 화면을 밖에서 열면 BFF 가 심는 쿠키가 웹뷰에 남지 않는다(0011).
- Android 의 `intent://` 는 셸이 앱 주소로 풀어 연다 — 웹뷰는 크롬처럼 이 주소를 다루지 못한다.
- `expo install` 이 레포와 다른 pnpm 을 불러 실패해서, Expo 가 고른 버전을 그대로 `corepack pnpm --filter @checkout/mobile add` 로 넣었다. 원인은 PATH 앞의 전역 pnpm(9.x)이 `packageManager`(10.x)와 달라서였고, 맞는 pnpm 을 PATH 앞에 두면 `expo install` 이 그대로 된다(12/17 확인, `.claude/rules/mobile.md`).
