# 앱 (apps/mobile)

웹(`apps/web`)을 웹뷰로 띄우는 Expo 셸이다. 화면은 웹에서 만든다. 팀 규칙은 `../../.claude/rules/mobile.md`, 빌드 · 디버깅 방식은 결정 기록 0022.

## 처음 한 번

```bash
cp .env.example .env.local   # 셸이 띄울 웹 주소와 서버 API 주소(기본 dev)
```

EAS 빌드를 돌리려면 Expo 계정으로 로그인하고(`npx eas-cli login`), 조직 `checkoutdev` 에 초대받는다.

## 띄우기

| 하려는 것                               | 명령                                        | 언제                             |
| --------------------------------------- | ------------------------------------------- | -------------------------------- |
| Expo Go 로 띄우기                       | `pnpm dev --go` → 휴대폰 Expo Go 로 QR      | 네이티브 모듈이 없는 셸 일       |
| 개발용 빌드를 로컬로 만들어 띄우기(Mac) | `npx expo run:android` · `npx expo run:ios` | 네이티브 모듈이 들어간 일        |
| 이미 깔린 개발용 빌드에 붙기            | `pnpm dev` 후 앱 열기                       | 빌드는 그대로 두고 JS 만 바꿀 때 |

`expo-dev-client` 가 들어 있어 `pnpm dev` 는 개발용 빌드 쪽으로 뜬다. Expo Go 로 열려면 `--go` 를 붙이거나 띄운 뒤 `s` 를 누른다.

Android 실기기를 USB 로 붙이면 `adb reverse tcp:8081 tcp:8081` 로 개발 서버에 닿는다. iPhone 은 Mac 과 같은 와이파이여야 한다.

## 디버깅

- 웹뷰 안의 웹 — Android 는 크롬 `chrome://inspect`, iOS 는 Mac 사파리 [개발자용] 메뉴. 개발 중(`__DEV__`)에만 열린다.
- 셸(RN) — 개발 서버 터미널의 로그, 기기를 흔들어 여는 개발 메뉴.

## EAS 빌드 (`eas.json`)

| 프로필        | 무엇                                                                | 명령                                                                |
| ------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `development` | 개발용 빌드 — Windows · iPhone 실기기에 나눠 줄 때                  | `npx eas-cli build --profile development --platform <android\|ios>` |
| `preview`     | 팀원 · 시험용 빌드(Android APK, iPhone 은 등록한 기기만)            | `npx eas-cli build --profile preview --platform <android\|ios>`     |
| `dev`         | dev 환경 앱(CheckOut Dev) — TestFlight · Play 내부 테스트로 나눌 때 | `npx eas-cli build --profile dev --platform <android\|ios>`         |
| `production`  | 스토어용                                                            | `npx eas-cli build --profile production --platform <android\|ios>`  |

- 무료 요금제는 서버 빌드 횟수가 한 달에 정해져 있다 — Mac 은 평소 로컬로 만들고, 나눠 줄 빌드만 서버로.
- iPhone 에 깔려면 기기를 먼저 등록한다: `npx eas-cli device:create` 로 나온 링크를 그 iPhone 에서 열고, 그 뒤 빌드를 다시 만든다.
- 웹 주소와 API 주소는 프로필마다 `eas.json` 의 `env` 가 정한다(`.env.local` 은 서버에 올라가지 않는다).
- `dev` 빌드를 TestFlight 에 올릴 때는 빌드 종류를 앞에 붙인다: `EXPO_PUBLIC_APP_VARIANT=dev npx eas-cli submit --platform ios --profile dev`. `submit` 은 빌드 프로필의 `env` 를 읽지 않아, 빠뜨리면 운영 번들 ID 로 본다.
