# 0020 웹 ↔ 앱 브리지는 메시지 하나의 통로와 공용 zod 정의로 주고받는다

- 상태: 제안
- 날짜: 2026-12-17
- 정한 곳: 이슈 #321 · 12/17 논의(공식 문서 · 공개 사례 비교)

## 정한 것

- **통로** — 웹 → 앱은 `window.ReactNativeWebView.postMessage(<JSON 문자열>)` 하나, 앱 → 웹은 셸이 `injectJavaScript` 로 `window.CheckOutBridge.receive(<JSON 문자열>)` 하나를 부른다. 앱 → 웹은 필요한 메시지가 생길 때 만든다. 웹은 받는 쪽을 쓰는 화면에서 `subscribeAppMessages`(`lib/app-bridge.ts`)로 `window.CheckOutBridge` 를 두고, 셸은 그것이 있을 때만 부른다.
- **봉투** — `{ type, payload? }`. 정의는 `packages/shared` 의 zod 스키마 한 곳(`app-bridge.ts`)이고 웹 · 앱이 같이 쓴다.
- **받는 쪽 검사** — 셸은 우리 웹 출처(`EXPO_PUBLIC_WEB_URL` 의 origin)와 글자 그대로 같은 문서가 보낸 것만, 스키마를 통과한 것만 처리한다.
- **옛 앱 대응** — 모르는 `type` 은 양쪽 다 무시한다. 메시지는 더하기만 하고 이름 · 모양을 바꾸지 않는다(바꿔야 하면 새 이름). 웹은 사용자 에이전트의 앱 버전(0021)으로 새 메시지를 받을 수 있는 앱인지 가린다.
- **첫 메시지** — 웹 → 앱 `LOGOUT`(웹이 로그아웃됨) · `WITHDRAW`(탈퇴 성공). 응답 없음.
- **앱 → 웹 첫 메시지(12/19, 0024)** — `APP_ACTIVE`(앱이 다시 앞으로 옴). Android 웹뷰는 다른 앱에 다녀와도 페이지에 가려짐 · 보임 신호를 주지 않아, 셸이 `AppState` 로 알린다. 응답 없음. 웹은 이때 저장물 · 한도 · 동의 상태를 다시 받는다(#519, `AppReturnRefresher`).
- **창 · 시트 · 메뉴 메시지(12/27, #431)** — 웹 → 앱 `MODAL_OPENED`(열림) · `MODAL_CLOSED`(열린 것이 하나도 없음). 누르지 않아도 저절로 열린 창(약관 변경 공지)이 쌓은 기록 칸은 Android 웹뷰의 `goBack()` 이 건너뛰어 창 대신 앱이 닫혔다. 셸은 열려 있는 동안 Android 뒤로 가기를 받으면 페이지의 `history.back()` 을 불러 웹의 닫는 규칙에 맡긴다. 이 메시지를 모르는 옛 앱은 전과 같다. 응답 없음.
- **바깥 링크 실패(12/28, #436)** — 앱 → 웹 `OPEN_LINK_FAILED`(인앱 브라우저 · 다른 앱을 열지 못함). 셸이 링크를 열어 웹은 결과를 모른다. 웹은 루트 레이아웃에서 받아 토스트로 알린다. 응답 없음.
- **공유받은 파일(1/1, 0037)** — 웹 → 앱 `READ_SHARED_FILE`(구간 부탁) · `DELETE_SHARED_FILE`, 앱 → 웹 `SHARED_FILE_PART`(답). 답이 필요한 첫 메시지라 `requestId` 로 짝을 맞추고 웹이 10초까지 기다린다.
- **싣지 않는 것** — 토큰 · 인가 코드 같은 비밀 값.
- **응답 짝 맞추기는 나중에** — 답이 필요한 메시지(사진 · 권한 등)가 생기면 봉투에 `requestId` 를 선택 칸으로 더하고 제한 시간을 둔다. 기존 메시지는 바뀌지 않는다.

## 왜

- `postMessage` + `onMessage` · `injectJavaScript` 는 `react-native-webview` 공식 안내가 제시하는 통신 방법이고, 살펴본 공개 사례(Close 기술 블로그 · webview-bridge · sph.sh 글)도 모두 이 통로와 `type` + 내용 봉투를 쓴다. Expo 셸은 OS 와 상관없이 통로가 하나라 OS 별로 나눌 일이 없다.
- 정의를 웹 · 앱이 따로 두면 이름이 어긋나도 모른다 — Close 는 타입 파일을 손으로 맞추다 "a real pain" 이었다고 적었다. 한 곳에 두면 컴파일에서 걸린다.
- 타입은 컴파일 때만 지킨다. 웹뷰 안의 다른 문서도 `postMessage` 를 부를 수 있어(카카오 로그인 화면이 웹뷰 안에 뜬다), 받은 값은 런타임에 검사한다. 웹이 이미 쓰는 zod 를 쓴다.
- 앱은 스토어에 나간 뒤에도 옛 버전이 몇 달씩 남고 웹은 배포하면 바로 바뀐다. 살펴본 사례 셋(Close · webview-bridge · sph.sh)이 모두 이 버전 차이를 설계에 넣었다.
- 0011 에서 토큰은 웹(Next 가 심는 httpOnly 쿠키)이 들기로 했다. 공유 저장의 앱 세션도 셸이 웹뷰 쿠키로 서버에서 따로 받는다(0025) — 브리지로 토큰을 넘길 일이 없다.
- 첫 메시지 둘은 답이 필요 없다. 쓰지 않는 응답 코드를 먼저 두지 않는다.

## 버린 안

- OS 별 통로(iOS `webkit.messageHandlers.<이름>` · Android `AndroidBridge.<이름>()`) — 셸이 Swift · Kotlin 일 때의 방식이다. RN 웹뷰는 통로가 하나다.
- 메시지마다 앱 → 웹 전역 함수(`window.response.<이름>`) — 메시지가 늘수록 전역이 늘고 검사할 곳이 흩어진다.
- 타입만 공유하고 런타임 검사 없이 받기 — 웹뷰 안 다른 문서의 메시지를 막지 못한다.
- 라이브러리(webview-bridge 등) 도입 — 메서드 호출 · Promise 응답이 기본인 구조라 지금 필요한 것(응답 없는 알림 둘)보다 크다.

## 다시 열 조건

- 브리지로 비밀 값을 넘겨야 할 때 — 웹뷰 안의 다른 문서(iframe 임베드 · 카카오 로그인 화면)도 메시지를 보낼 수 있다. Android 는 iframe 이 보낸 메시지를 바깥 페이지와 구분하지 못한다는 보고가 있는데(sph.sh), 12/17 실측(react-native-webview 14.0.1, Android 13)에서는 X 임베드 iframe 이 보낸 메시지의 주소가 iframe 출처(`https://platform.twitter.com`)로 와서 출처 검사로 걸러졌다. 그래도 라이브러리 · OS 버전에 기대는 동작이라, 비밀 값을 넘길 때는 셸이 바깥 문서에만 넣는 값(`injectedJavaScriptBeforeContentLoaded`)을 메시지에 같이 싣게 하는 등 보낸 문서를 가리는 방법을 먼저 정한다.
- 답이 필요한 메시지가 생길 때 — `requestId` · 제한 시간을 더한다.
- 앱 → 웹 메시지가 생길 때 — 웹에 `window.CheckOutBridge` 받는 쪽을 만든다. '앱이 앞으로 옴'은 필요 없다 — 12/17 실측에서 앱을 내렸다 올리면 웹에 `visibilitychange`(`visible`)가 왔다(Android 직접 만든 빌드 · iOS 시뮬레이터), 웹의 탭 복귀 다시 받기(#302)가 그대로 돈다.

## 알아 둘 것

- 셸에 `onMessage` 가 있어야 웹뷰가 페이지에 `window.ReactNativeWebView` 를 넣는다(공식 안내). 보낸 문서의 주소는 Android 는 출처만(`http://localhost:4274`), iOS 는 전체 주소로 온다(12/17 실측) — 셸은 주소에서 출처를 꺼내 비교한다. 웹의 `sendToApp` 은 그 값이 없으면(브라우저) 아무것도 하지 않는다.
- 셸은 `LOGOUT` 을 받으면 공유 저장의 앱 전용 세션을 끝내고, `WITHDRAW` 를 받으면 기기에서 비운다(0025).
- `LOGOUT` 은 사용자가 직접 로그아웃해 웹이 로그아웃됐을 때 간다 — 성공했을 때와, 서버 호출은 실패했지만 로그아웃 라우트가 쿠키를 지운 때(라우트가 실패를 답함). 출처 거절(403 `AUTH_FORBIDDEN_ORIGIN`)은 쿠키를 지우기 전에 돌아가 보내지 않는다. 라우트에 못 닿은 실패(네트워크 · 시간 초과)는 웹 로그인이 남아 있을 수 있어 보내지 않는다. 리프레시가 만료돼 로그인 화면으로 밀려나는 경우에는 가지 않는다 — 그때는 셸이 로그인 화면이 뜬 것을 보고 앱 세션을 끝낸다(0025).
- 새 메시지는 만들기 전에 사람에게 묻는다(`.claude/rules/mobile.md`).
- 참고한 공개 자료: [react-native-webview Guide](https://github.com/react-native-webview/react-native-webview/blob/master/docs/Guide.md) · [Close — Communicating with React Native Web Views](https://making.close.com/posts/react-native-webviews/) · [webview-bridge 하위 호환](https://gronxb.github.io/webview-bridge/backward-compatibility/new-method.html) · [sph.sh — WebView Communication Patterns](https://sph.sh/en/posts/mobile-micro-frontends-webview-communication-patterns/)
