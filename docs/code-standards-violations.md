# 코드 기준 — 알려진 위반

코드 기준 장부(`docs/code-standards.md` · 앱 장부 `docs/code-standards-mobile.md`)는 **기준**만 담고, 기준을 안 지키는 기존 코드는 여기에 장부 번호별로 둔다.

- 고치는 때: 그 파일을 고치는 작업에서 함께 고친다. 이 목록만 보고 일괄로 고치지 않는다 — 구조 변경은 따로 한다(`AGENTS.md` "요청 범위 밖은 고치지 않는다").
- 고쳤으면 그 줄을 지운다. 새로 찾은 위반은 번호 아래에 더한다. 개수는 적지 않는다.
- 판단이 갈리는 것(기준을 안 지키는지 확실하지 않은 것)은 여기 두지 않고 리뷰에서 묻는다.

C-13 두 곳은 #340 에서 고쳤다.

## C-17 조회 컴포넌트는 성공 화면만 그린다

공용 `QueryBoundary` 는 한 번 실패하면 다시 들어와도 실패 화면에 남는다. 그래서 아래는 경계에 맡기지 않고 화면에서 받아 로딩 · 실패를 직접 가른다. #484 에서 경계를 고치면 되돌린다.

- `apps/web/src/features/collection/components/CollectionItemsScreen.tsx` — 목록.
- `apps/web/src/features/collection/components/CollectionAttentionScreen.tsx` — 두 묶음.
- `apps/web/src/features/collection/components/CollectionItemDetailScreen.tsx` — 상세.
- `apps/web/src/features/collection/components/CollectionItemCategory.tsx` — 고를 카테고리. 되돌릴 때 경계는 시트가 열렸을 때만 그린다. 닫힌 시트도 안을 그려 두어, 늘 그리면 다시 열어도 실패로 남는다.

## M-14 앱 시험은 Jest(`jest-expo` + React Native Testing Library)로

- `apps/mobile` 의 시험 러너가 Vitest(node 환경)다 — `apps/mobile/vitest.config.ts` · `src/features/shell/utils.test.ts`. 러너를 바꾸는 일은 의존성을 들이는 일이라 결정 기록(C-41)과 함께 따로 한다. 그 전까지 새 시험도 지금 러너로 쓴다.
