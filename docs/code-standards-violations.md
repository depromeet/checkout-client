# 코드 기준 — 알려진 위반

코드 기준 장부(`docs/code-standards.md`)는 **기준**만 담고, 기준을 안 지키는 기존 코드는 여기에 장부 번호별로 둔다.

- 고치는 때: 그 파일을 고치는 작업에서 함께 고친다. 이 목록만 보고 일괄로 고치지 않는다 — 구조 변경은 따로 한다(`AGENTS.md` "요청 범위 밖은 고치지 않는다").
- 고쳤으면 그 줄을 지운다. 새로 찾은 위반은 번호 아래에 더한다. 개수는 적지 않는다.
- 판단이 갈리는 것(기준을 안 지키는지 확실하지 않은 것)은 여기 두지 않고 리뷰에서 묻는다.

## 컴포넌트

- **C-13** 내보내지 않는 하위 컴포넌트를 같은 파일에 둔다
  - `apps/web/src/components/list-cell/ListCell.tsx:56` `ListCellContent`
  - `apps/web/src/components/query-boundary/QueryErrorBoundary.tsx:33` `QueryErrorFallback` — Next `catchError` 에 넘기는 함수라 둘째 인자(`ErrorInfo`)를 받는다. 옮길 때 그 모양을 지킨다.
