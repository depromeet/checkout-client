# 0026 iOS 공유 확장은 expo-share-extension 으로 React Native 화면을 띄운다

- 상태: 확정
- 날짜: 2026-12-17
- 정한 곳: 이슈 #326, #321 검증 결과 댓글(12/17)

## 정한 것

- iOS 공유 확장은 `expo-share-extension` **6.0.0-beta** 로 만든다. 확장 안에서 React Native 화면(`index.share.js`)을 띄우고, 공유 시트를 떠나지 않고 그 자리에서 저장한다.
- 앱 세션 토큰(0025)은 Expo 공식 `expo-secure-store` 로 키체인에 둔다.
- 앱에서도 서버 응답은 웹과 같이 `zod` 로 검사한다(0001, C-51).
- 라이브러리가 확장의 최소 iOS 를 15.1 로 박아 SDK 58(16.4 이상)에서 빌드가 깨지는 것은 로컬 config plugin(`apps/mobile/plugins/with-share-extension-deployment-target.js`)으로 맞춘다.
- 공유 확장은 앱 셸과 별도 프로세스라 셸의 웹뷰를 그대로 쓸 수 없다. 확장 안에 새 웹뷰를 만드는 것은 가능하지만, 아래 비교에 따라 RN 화면을 유지한다(M-01). 색 · 글자 · 그림자는 웹과 같은 토큰(`@checkout/shared` 의 `designTokens`, 0028)에서 꺼낸다.
- 투명 시트 · 키보드 따라 올리기 · 처리 중 끌어내려 닫기 방지는 `patches/expo-share-extension@6.0.0-beta.patch` 에서 라이브러리의 Swift 템플릿을 고친다. `pnpm install` 때 패치하고 라이브러리 plugin 이 그대로 복사하므로, 생성 파일을 치환하던 `with-share-extension-clear-sheet.js` 는 없앤다. 정확한 버전에 패치를 묶어, 버전을 올릴 때 패치 재검토가 빠지지 않게 한다(M-05).

## 왜

- Swift 코드(SwiftUI)를 최대한 피하고 웹 파트가 읽고 고칠 수 있는 TypeScript 로 만들기로 했다(12/17 재윤).
- Expo 공식 모듈에는 확장 안에서 화면을 그리는 것이 없다. `expo-sharing` 은 공유하면 앱을 연다.
- 정식판 5.0.6 은 SDK 54 까지이고 SDK 57 에서 켜지자마자 죽는다는 이슈(#121)가 있다. SDK 55 이상 고침은 6.0.0-beta 에만 있다.
- 12/17 iOS 27.3 시뮬레이터(Xcode 27.3)에서 확인: 확장이 켜지고(새 아키텍처), 사파리에서 공유한 링크를 받고, 앱이 키체인에 쓴 값을 확장이 읽고, 확장에서 앱을 연다(앱이 켜져 있을 때 · 꺼져 있을 때).

## 버린 안

- 확장 안의 새 웹뷰로 웹 공유 화면 띄우기 — 셸의 웹뷰를 재사용하는 것과 다른 안이다. 웹 화면 한 벌을 배포할 수 있는 장점이 있다. 다만 현재 웹의 `SaveLinkSheet` 는 로그인한 웹 페이지 안의 입력 시트이고, OS 가 준 링크로 시작하는 확장 전용 라우트는 없다. 별도 웹뷰의 로그인 전달 · 공유 입력 · 닫기 · 앱 열기 계약이 필요하며, 앱 세션 토큰을 주입 JS 로 넘기지 않아야 한다(M-08 · M-09). 원격 페이지 로딩과 실패 처리도 늘어난다. 지금은 이미 검증한 RN 흐름을 유지한다. 이 안의 쿠키 공유 가능 범위 · 시작 시간 · 메모리는 실측하지 않았고, RN 이 더 빠르거나 가볍다고 확정한 것은 아니다.

- `@bacons/apple-targets` + SwiftUI — 시트가 빠르고 가볍지만 Swift 코드가 300줄 안팎 생기고 웹 파트가 유지하기 어렵다.
- `expo-sharing`(Expo 공식) — 앱 세션이 필요 없지만, 공유할 때마다 사용자가 보던 앱(인스타그램 등)을 떠나 CheckOut 으로 넘어간다.
- `expo-share-extension` 5.0.6 — SDK 58 에서 돌지 않는다.

## 런타임과 공유 범위

- `index.share.js` 는 확장 프로세스의 별도 JS 런타임이다. 앱의 `AppState` · 구독 · 모듈 전역 값 · 진행 중인 Promise 를 같이 쓰지 않는다. 예를 들어 `app-session.ts` 의 `reissuing` 은 각 런타임 안에서만 재발급을 묶는다.
- 앱과 확장은 `app.config.ts` 가 정한 App Group 을 권한에 넣고, 그 그룹의 키체인 `app-session` 항목을 `expo-secure-store` 로 같이 읽고 쓴다(0025). 웹뷰의 httpOnly 쿠키를 확장으로 옮기지 않는다. 운영 · dev 는 서로 다른 그룹이다.
- 앱 로그아웃 · 계정 변경과 확장의 재발급 응답이 겹칠 수 있다. `app-session.ts` 는 저장 직전에 키체인을 다시 읽어 보낸 리프레시 토큰과 같은지 확인하고, 다르면 늦은 응답으로 기존 계정을 되살리거나 새 세션을 지우지 않는다. 이 확인은 프로세스 사이의 원자적 잠금은 아니다. 동시 재발급까지 완전히 직렬화한다고 가정하지 않는다.
- 키체인 세션은 앱을 지워도 남는다. 앱과 확장은 App Group 저장소의 설치 표시도 같이 보고, 표시가 없으면 그 세션을 쓰지 않는다(0025).

## 두 벌 관리

- 웹에는 `apps/web/src/features/import/components/SaveLinkSheet.tsx` · `SaveLinkForm.tsx` 가 있고, 공유 확장에는 `apps/mobile/src/features/share/components/share-sheet.tsx` 가 있다. 완전히 같은 화면은 아니지만 링크 담기 · 메모 · 이미 담음 · 동의 안내가 겹친다.
- 문구 · 시안 변경 PR 에서 작성자는 아래 웹 파일과 앱 `apps/mobile/src/features/share/share-messages.ts` · `components/share-panels.tsx` 를 함께 확인한다. 웹에서 흐름을 연결하는 `SaveLinkSheet` · `SaveLinkForm` 만 확인하면 문구가 있는 파일을 놓칠 수 있다.

| 함께 맞출 내용              | 웹에서 확인할 파일 (`apps/web/src/` 기준)                                                          |
| --------------------------- | -------------------------------------------------------------------------------------------------- |
| 링크 담기 · 메모 입력       | `features/import/components/SaveLinkSheet.tsx` · `SaveLinkForm.tsx`                                |
| 링크 오류 · 메모 200자 안내 | `features/import/components/SaveInputGroup.tsx`                                                    |
| 이미 담음 안내              | `features/import/components/DuplicateDialog.tsx`                                                   |
| 동의 안내                   | `features/consent/consent-copy.ts`                                                                 |
| 저장 실패 안내              | `features/import/components/SaveLinkSheet.tsx` · `ImportScreen.tsx` · `features/chat/chat-copy.ts` |

- 같은 요구사항이면 같은 PR 에 반영하고, OS 공유에만 해당하는 차이는 리뷰에 적는다. 색 · 글자 · 그림자는 공통 `designTokens` 를 따른다. RN 변경은 앱 빌드 배포가 필요하므로 웹 배포만으로 두 화면이 모두 바뀌었다고 보지 않는다.

## 알아 둘 것

- Swift 패치의 투명 배경은 상위 시스템 뷰들의 공개 `backgroundColor` · 그림자 속성을 지운다. 시스템 뷰 계층에 기대므로 iOS 변경 뒤 다시 확인한다.
- 확장에서는 RN 키보드 높이가 0 으로 와서 Swift 가 키보드 알림을 직접 받고 루트 뷰의 transform 을 옮긴다. RN 의 `share-sheet-hold` nativeID 를 찾아 처리 중 시스템 끌어내리기를 막는다. 이 ID 를 바꾸면 `share-overlay.tsx` 와 패치를 함께 바꾼다.
- 패치는 `pnpm patch expo-share-extension@6.0.0-beta` → Swift 수정 → `pnpm patch-commit <작업 폴더>` 로 갱신한다. 라이브러리 업데이트 때 새 템플릿과 비교하고 두 플랫폼 개발 빌드를 확인한다. 새 버전에서 패치가 필요 없어졌다면 패치 파일 · `patchedDependencies` · 잠금 파일을 함께 정리한다.

- 베타 판이다. 정식판이 나오면 올리고, 최소 iOS 보정 플러그인을 지울 수 있는지 본다.
- 공유 확장의 메모리 한도는 약 120MB 다. React Native 가 같이 뜨므로 실기기 Release 빌드에서 확인해야 한다. 확장 화면에는 React Query 같은 라이브러리를 들이지 않는다.
- 확장에서 앱 열기(`openHostApp`)는 Apple 이 공식으로 열어 둔 방법이 아니다(응답자 체인으로 `UIApplication` 을 찾는 우회). iOS 업데이트나 앱 심사에서 막힐 수 있어 `useShareFlow` 의 `openApp` 한 곳에서만 부른다. 앱 URL 스킴(운영 `checkoutapp` · dev 앱 `checkoutapp-dev`, `app.config.ts`)이 있어야 한다. 빈 경로(`''`)로 부르면 6.0.0-beta 의 Swift 쪽이 경로를 나눠 첫 조각을 꺼내다 확장이 죽는다(Index out of range) — `'/'` 처럼 경로를 넣어 부른다.
- 네이티브 코드가 있어 Expo Go 로는 띄울 수 없다 — 개발 빌드가 필요하다(#323). 확장 번들은 metro 가 `index.share.js` 에서 따로 만든다(`metro.config.js`).

## 다시 열 조건

웹에 OS 공유 전용 라우트와 인증 · 닫기 · 앱 열기 계약이 갖춰지면 웹뷰 안을 다시 비교한다.
실기기에서 메모리 한도를 넘으면, 라이브러리가 Expo SDK 업그레이드를 따라오지 못하면, `openHostApp` 이 막히면 — SwiftUI 타깃이나 `expo-sharing` 을 다시 본다.

관련 기준: `docs/code-standards.md` C-41 · 결정 기록 0025 · 0027(안드로이드 공유 시트) · 0028(앱 디자인 토큰)
