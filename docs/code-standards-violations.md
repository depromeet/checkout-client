# 코드 기준 — 알려진 위반

코드 기준 장부(`docs/code-standards.md` · 앱 장부 `docs/code-standards-mobile.md`)는 **기준**만 담고, 기준을 안 지키는 기존 코드는 여기에 장부 번호별로 둔다.

- 고치는 때: 그 파일을 고치는 작업에서 함께 고친다. 이 목록만 보고 일괄로 고치지 않는다 — 구조 변경은 따로 한다(`AGENTS.md` "요청 범위 밖은 고치지 않는다").
- 고쳤으면 그 줄을 지운다. 새로 찾은 위반은 번호 아래에 더한다. 개수는 적지 않는다.
- 판단이 갈리는 것(기준을 안 지키는지 확실하지 않은 것)은 여기 두지 않고 리뷰에서 묻는다.

C-13 두 곳은 #340 에서 고쳤다.

아래 M-01 은 앱 장부보다 먼저 병합된 공유 시트(#328)에서 나왔다.

## M-01 RN 으로 그리는 화면은 결정 기록이 `확정` 된 뒤에 병합한다

- 공유 시트(RN 화면)의 결정 기록 `docs/decisions/0026-expo-share-extension.md` · `0027-android-share-activity.md` 가 상태 `제안` 인 채로 병합됐다. #396 에서 내용을 보완했으며, PR 리뷰에서 팀이 `확정` 한 뒤 이 줄을 지운다.

## M-14 앱 시험은 Jest(`jest-expo` + React Native Testing Library)로

- `apps/mobile` 의 시험 러너가 Vitest(node 환경)다 — `apps/mobile/vitest.config.ts` · `src/features/shell/utils.test.ts`. 러너를 바꾸는 일은 의존성을 들이는 일이라 결정 기록(C-41)과 함께 따로 한다. 그 전까지 새 시험도 지금 러너로 쓴다.
