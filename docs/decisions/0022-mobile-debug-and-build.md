# 0022 앱은 Mac 에선 로컬로 개발 빌드하고, 나눠 줄 빌드 · 스토어 빌드는 EAS 로 만든다

- 상태: 제안
- 날짜: 2026-12-17
- 정한 곳: 이슈 #323 · 12/17 논의

## 정한 것

- **빌드는 넷** — `apps/mobile/eas.json` 프로필.
  - `development` — 개발용 빌드(`expo-dev-client`). 네이티브 모듈이 들어간 기능을 시험할 때. 내부 배포
  - `preview` — 팀원 · 시험용으로 나눠 주는 빌드. 내부 배포(Android 는 APK, iPhone 은 등록한 기기만)
  - `dev` — dev 환경을 보는 앱(CheckOut Dev)을 TestFlight · Play 내부 테스트로 나눠 주는 빌드. 운영 앱과 번들 ID 가 달라 한 기기에 같이 깔린다(이슈 #391 에서 더함)
  - `production` — 스토어(Play · App Store)에 올리는 빌드
- **어디서 만드나** — Mac 팀원은 평소 개발용 빌드를 로컬(`npx expo run:android` · `npx expo run:ios`)에서 만든다. 팀원에게 나눠 줄 빌드와 스토어 빌드만 EAS 서버에서 만든다. Windows 팀원은 EAS 가 만든 빌드를 받아 쓴다.
- **EAS 프로젝트는 팀 조직 `checkoutdev` 아래**(`@checkoutdev/checkout`) — 팀원을 조직에 초대해 각자 빌드를 돌리고 받는다.
- **웹 주소와 API 주소는 프로필마다** `eas.json` 의 `env` 로 — `development` · `preview` · `dev` 는 dev, `production` 은 운영. 둘은 같은 환경이어야 한다(0025). 번들에 그대로 들어가는 공개 값이다.
- **버전** — 사용자에게 보이는 `version` 은 `app.json` 에서 손으로 올린다. 빌드 번호(`versionCode` · `buildNumber`)는 EAS 가 들고(`appVersionSource: remote`) 스토어 빌드마다 올린다(`autoIncrement`).
- **서명** — Android 키스토어 · iOS 인증서 · 프로파일은 EAS 가 만들고 보관한다(Expo 관리 자격 증명).
- **디버깅** — 웹뷰 안의 웹은 Android 는 크롬 `chrome://inspect`, iOS 는 Mac 사파리 [개발자용] 메뉴로 본다(개발 중에만 열린다 — 셸의 `webviewDebuggingEnabled={__DEV__}`). 셸(RN) 쪽은 개발 서버 로그와 개발 메뉴로 본다. Android 실기기는 USB(`adb reverse tcp:8081 tcp:8081`), iPhone 은 같은 와이파이로 개발 서버에 붙는다.

## 왜

- 네이티브 모듈이 들어가는 일(공유 확장 #328 · 쿠키 디스크 쓰기 · 내비게이션 바)부터는 Expo Go 로 못 띄워, 개발용 빌드가 있어야 한다.
- EAS 무료 요금제는 낮은 우선순위 빌드를 한 달에 정해진 횟수만 쓰고, 다 쓰면 다음 달 초기화까지 기다려야 한다(Expo 요금제 문서). 다시 빌드할 일이 잦은 개발용 빌드를 서버에서 만들면 금방 닿는다. Mac 은 로컬 빌드가 빠르고 횟수가 없다.
- iPhone 에 설치하려면 서명이 필요해 Windows · 계정 없는 팀원은 로컬로 만들 수 없다. 서버 빌드는 등록한 기기 누구에게나 링크로 준다.
- 개인 계정 아래 두면 빌드를 계정 주인만 돌릴 수 있어 모든 빌드가 한 사람을 거친다.
- 빌드 번호를 로컬에 두면 빌드할 때마다 `app.json` 을 고쳐 커밋해야 하고 팀원끼리 번호가 엇갈린다. Expo 문서가 `remote` 를 권한다.

## 버린 안

- 모든 빌드를 EAS 로 — 무료 횟수에 금방 닿고, 빌드마다 대기열을 기다린다.
- 모든 빌드를 로컬로 — Windows 팀원이 iPhone 빌드를 못 하고, 서명 · 키를 사람마다 따로 들게 된다.
- 개인 계정 아래 EAS 프로젝트 — 빌드가 한 사람을 거친다.
- 빌드 번호를 `app.json` 에(`appVersionSource: local`) — 빌드마다 커밋이 필요하고 번호가 엇갈린다.

## 다시 열 조건

- 무료 빌드 횟수가 모자라 대기가 잦을 때 — 유료 요금제 또는 로컬 빌드를 늘린다.
- 스토어 배포를 자동으로(EAS Submit · Workflows) 돌리기로 할 때.

## 알아 둘 것

- 빌드할 때 EAS 는 `.gitignore` 를 따라 파일을 올려 `apps/mobile/.env.local` 은 올라가지 않는다 — 서버 빌드의 웹 주소는 `eas.json` 의 `env` 가 정한다.
- iPhone 내부 배포는 기기를 등록해야(`eas device:create`) 설치된다. 새 기기를 더하면 빌드를 다시 만든다. Apple 쪽 처리는 길게 하루 이틀 걸릴 수 있다.
- Play 는 새 앱의 첫 번들(AAB)을 Play Console 에 손으로 올려야 한다.
- 개발용 빌드에는 `expo-dev-client` 가 `exp+checkout://` 스킴을 자동으로 붙인다(개발 서버 주소를 여는 데 씀). 스토어 빌드에는 들어가지 않으니 앱 자체 스킴은 따로 정한다(#328).
- OTA 업데이트(`expo-updates`)를 붙일 때는 `runtimeVersion` 정책을 `appVersion` 으로 둔다. 업데이트를 받아 도는 앱은 `expoConfig` 를 업데이트 매니페스트에서 읽어서, 묶지 않으면 버전을 올린 업데이트를 받은 옛 앱도 새 버전을 사용자 에이전트(0021)에 달고 웹은 새 메시지를 받을 수 있는 앱으로 잘못 본다(#330 리뷰). 지금은 `expo-updates` 가 없다.
- 12/17 은 레포의 '공개된 지 7일' 규칙 때문에 `expo 58.1.2` · `expo-dev-client 58.0.22` 를 넣었다(Expo 권장은 `~58.1.4` · `~58.0.23`). 7일이 지나면 권장 버전으로 올린다. 같은 날 Mac 에서 두 OS 개발용 빌드(`expo run:android` · `expo run:ios`)가 이 버전으로 빌드되고 웹을 띄우는 것을 확인했다.
