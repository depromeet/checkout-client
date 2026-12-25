# 코드 기준 — 알려진 위반

코드 기준 장부(`docs/code-standards.md` · 앱 장부 `docs/code-standards-mobile.md`)는 **기준**만 담고, 기준을 안 지키는 기존 코드는 여기에 장부 번호별로 둔다.

- 고치는 때: 그 파일을 고치는 작업에서 함께 고친다. 이 목록만 보고 일괄로 고치지 않는다 — 구조 변경은 따로 한다(`AGENTS.md` "요청 범위 밖은 고치지 않는다").
- 고쳤으면 그 줄을 지운다. 새로 찾은 위반은 번호 아래에 더한다. 개수는 적지 않는다.
- 판단이 갈리는 것(기준을 안 지키는지 확실하지 않은 것)은 여기 두지 않고 리뷰에서 묻는다.

C-13 두 곳은 #340 에서 고쳤다.

아래 M-01 ~ M-12 는 앱 장부보다 먼저 병합된 공유 시트(#328)에서 나왔다.

## M-01 RN 으로 그리는 화면은 결정 기록이 `확정` 된 뒤에 병합한다

- 공유 시트(RN 화면)의 결정 기록 `docs/decisions/0026-expo-share-extension.md` · `0027-android-share-activity.md` 가 상태 `제안` 인 채로 병합됐다.

## M-04 config plugin 은 설정만 바꾼다 — 정규식으로 생성 파일을 고치지 않는다

- `apps/mobile/plugins/with-share-extension-clear-sheet.js` — `withXcodeProject` 안에서 `expo-share-extension` 이 만든 Swift 파일을 글자 바꾸기로 고친다(`fs.writeFileSync`).
- `apps/mobile/plugins/with-android-share-activity.js` — dangerous mod 가 `modules/` 의 파일을 복사하지 않고 Kotlin 소스를 만들어 쓴다(M-05 를 고치면 복사로 바뀐다).

## M-05 네이티브 코드는 진짜 소스 파일로 둔다

- `apps/mobile/plugins/with-android-share-activity.js` — `ShareActivity.kt` 를 문자열(`shareActivitySource`)로 만든다.
- `apps/mobile/plugins/with-share-extension-clear-sheet.js` — 끼워 넣는 Swift 코드가 문자열(`METHODS_PATCH` · `ROOT_VIEW_PATCH`)이다.

## M-06 번들 ID 에서 나오는 값은 앱 설정 한 곳에서 계산한다

- `apps/mobile/src/lib/app-session/app-session.ts` 의 `ACCESS_GROUP`(`'group.dev.checkout.app'`) — App Group 을 번들 ID 에서 계산하지 않고 글자로 적었다. 앱 설정은 아직 `app.json` 이다(`app.config.ts` 없음).

## M-10 JS 진입점의 결정 기록에 앱과 같이 쓰는 것과 막는 방법을 적는다

- `docs/decisions/0026-expo-share-extension.md` — iOS 공유 확장이 앱과 다른 JS 런타임인지, 앱과 같이 쓰는 것(키체인 등)이 무엇인지 적지 않았다.
- `docs/decisions/0027-android-share-activity.md` — RN 을 띄우지 않는 네이티브 화면(Kotlin)을 다른 안으로 적지 않았다.

## M-12 접근성은 `role` · `aria-*` 로 준다

- `apps/mobile/src/features/share/components/` 의 `dev-session-input.tsx` · `link-preview-card.tsx` · `memo-field.tsx` · `share-button.tsx` · `share-panels.tsx` · `share-sheet.tsx` · `share-toast.tsx` · `sheet-failure.tsx` · `sheet-header.tsx` — `accessibilityRole` · `accessibilityLabel` · `accessibilityState` · `accessibilityLiveRegion` · `accessibilityElementsHidden` 계열을 쓴다.

## M-14 앱 시험은 Jest(`jest-expo` + React Native Testing Library)로

- `apps/mobile` 의 시험 러너가 Vitest(node 환경)다 — `apps/mobile/vitest.config.ts` · `src/features/shell/utils.test.ts`. 러너를 바꾸는 일은 의존성을 들이는 일이라 결정 기록(C-41)과 함께 따로 한다. 그 전까지 새 시험도 지금 러너로 쓴다.
