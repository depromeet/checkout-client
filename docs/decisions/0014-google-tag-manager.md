# 0014 웹 통계는 GTM 으로 싣고 GA4 는 GTM 안에서 연결한다 — 운영 배포에만

- 상태: 제안
- 날짜: 2026-12-08
- 정한 곳: 이슈 #106

## 정한 것

- 코드에는 Google Tag Manager(GTM)만 싣는다. Next 공식 패키지 `@next/third-parties` 의 `GoogleTagManager` 를 루트 레이아웃에 단다. 버전은 `next` 와 같게 고정한다.
- GA4 는 코드에 두지 않고 GTM 컨테이너 안에서 Google 태그로 연결한다. 페이지 뷰는 GA4 향상된 측정(브라우저 기록 기반 페이지 변경)이 센다.
- 컨테이너 ID 는 서버 환경 변수 `GTM_ID` 로 받고, Vercel 이 주는 `VERCEL_ENV` 가 `production` 일 때만 싣는다(`src/lib/env.ts` 의 `getGtmId`). 로컬 · dev · PR 미리보기에는 싣지 않는다.
- 운영인데 값이 없거나 `GTM-` 로 시작하지 않으면 빌드가 멈춘다.
- 이벤트를 더할 때는 `sendGTMEvent` 로 dataLayer 에 넣고, GA4 로 보내는 것은 GTM 트리거에서 정한다.

## 왜

- 이벤트 · 지표를 나중에 더한다. 태그 · 트리거를 GTM 에서 고치면 배포 없이 바뀌고, 다른 도구(광고 픽셀 등)도 코드 없이 붙는다.
- 운영 통계에 개발 · 미리보기 트래픽이 섞이지 않는다. 값을 Vercel Production 에만 넣는 것에 기대지 않고 코드에서도 막는다.
- `GoogleTagManager` 는 하이드레이션 뒤에 스크립트를 받아 첫 화면을 막지 않는다. 스니펫을 손으로 쓰지 않아도 된다.

## 버린 안

- GA4 를 코드에서 직접(`GoogleAnalytics`) — 단순하지만 이벤트 · 도구를 더할 때마다 배포해야 한다.
- 코드의 GA4 와 GTM 을 함께 — 페이지 뷰가 두 번 잡힌다.
- `next/script` 로 GTM 스니펫 직접 쓰기 — 의존성은 없지만 같은 일을 손으로 다시 쓴다.

## 다시 열 조건

URL 이 곧 권한인 경로(공유 링크 등)가 생겨 GTM 을 빼야 하거나, 앱(웹뷰)과 웹의 통계를 나눠 보거나, 개발용 GTM 환경을 따로 두기로 하면.

관련 기준: `docs/code-standards.md` C-41
