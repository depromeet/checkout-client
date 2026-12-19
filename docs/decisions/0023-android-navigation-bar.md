# 0023 Android 내비게이션 바는 `expo-navigation-bar` 로 대비 막을 끄고 버튼을 늘 어둡게 둔다

- 상태: 제안
- 날짜: 2026-12-19
- 정한 곳: 이슈 #325

## 정한 것

- `expo-navigation-bar` 를 들이고 config plugin 만 쓴다 — `enforceContrast: false`, `style: "dark"`. JS 에서는 부르지 않는다.
- 휴대폰이 다크 모드여도 내비게이션 바는 투명 + 어두운 버튼이라, 아래 흰 웹 화면이 그대로 비친다. 상태 표시줄 글자를 늘 어둡게 둔 것(`App.tsx` 의 `StatusBar style="dark"`)과 같은 이유다.

## 왜

- 12/19 실기기(SM-G781N · Android 13 · 3버튼 내비게이션)에서 Play 빌드 1.0.0 (vc2)를 껐다 켜서 쟀다. 밝은 모드에서는 바가 `#FFFFFF` 인데 다크 모드에서는 `#999999` 회색 띠였다.
- RN 0.88 은 액티비티를 만들 때(`WindowUtil.kt` 의 `enableEdgeToEdge`) 앱이 다크 모드면 바 버튼을 밝게 정한다. 대비 강제가 켜져 있으면 시스템이 그 버튼 밑에 반투명 어두운 막을 까는데, 그 막이 흰 웹 위에 얹혀 회색이 된다.
- 대비 강제를 끄면 RN 은 버튼 색을 건드리지 않는다. 그래서 테마 값(`android:windowLightNavigationBar`)이 그대로 남는다. 플러그인이 이 두 값을 테마에 넣으므로 켜는 순서에 기대지 않는다.
- 같은 기기에서 이 설정으로 만든 release 빌드(패키지 이름만 바꾼 임시 앱)는 다크 · 밝은 모드 모두 바가 `#FFFFFF` 였고 버튼이 어둡게 보였다.

## 버린 안

- `expo-system-ui` 로 `app.json` 의 `"userInterfaceStyle": "light"` 를 Android 에 적용하기 — 같은 기기에서 release 빌드로 쟀는데 다크 모드에서 여전히 `#999999` 였다. 이 라이브러리가 밝은 모드를 거는 때(Expo 액티비티 리스너의 `onCreate`)가 RN 이 바 색을 정한 뒤라서다.
- 셸에 손으로 쓴 네이티브 코드나 config plugin — 같은 일을 하는 Expo 공식 모듈이 있다.

## 다시 열 조건

- 웹에 어두운 화면(다크 모드 · 어두운 전체 화면)이 생길 때 — 어두운 바탕 위에 어두운 버튼이 된다. 그때는 화면마다 `NavigationBar.setStyle` 로 바꾸거나 대비 막을 다시 켠다.
- 셸이 웹뷰 아래에 다른 색 영역을 둘 때.

## 알아 둘 것

- 네이티브 모듈이라 새 빌드가 있어야 실린다. 이미 깔린 빌드는 그대로다.
- `style` 값은 버튼이 아니라 바 기준 이름처럼 읽히지만, 플러그인 코드는 `"dark"` 일 때 `windowLightNavigationBar` 를 `true` 로 넣는다 — 밝은 바탕용 어두운 버튼이다(`expo-navigation-bar` 58.0.4 `withNavigationBar.js`). 실기기에서도 그렇게 보였다.
- 제스처 내비게이션 모드와 Android 13 밖의 버전은 재지 않았다.
