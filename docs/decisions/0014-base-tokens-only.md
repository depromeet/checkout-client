# 0014 디자인 토큰은 1팀 파일의 기본 변수만 — 컴포넌트 · 브랜드 토큰을 두지 않는다

- 상태: 제안
- 날짜: 2026-12-08
- 정한 곳: 이슈 #99

## 정한 것

- 토큰 원본은 1팀 Figma 파일의 자체 변수 Color · Status · Scale 이다. 옛 디자인 시스템 파일(Depromeet19 Design System)과, 1팀 파일 화면이 끌어 쓰는 다른 파일(라이브러리) 변수는 `figma-tokens.json` 에 넣지 않는다.
- Component(`button/radius` · `color/text-strong` 등) · Brand(`primary/normal` 등) 토큰은 두지 않는다. 컴포넌트는 Design System 페이지에서 그 자리에 연결된 기본 변수를 클래스로 바로 쓴다 — `rounded-button-radius` → `rounded-12`, `text-text-strong` → `text-gray-900`.
- Dark · On Brand 모드는 없다. 생성기는 Dark 값이 있을 때만 `[data-theme='dark']` 블록을 만든다.
- 웹 이름(`codeSyntax.WEB`)이 `var(--…)` 꼴이 아니면(1팀 파일은 `gray/0` 처럼 변수 이름 그대로) 컬렉션 규칙으로 만든다. Status 는 `--semantic-*`, 테두리 두께(쓰임 범위 STROKE_FLOAT, `field/border`)는 `--border-width-*` → `border-width-field-border`.
- 생성기의 Component · Brand · On Brand 처리 코드는 남겨 둔다 — 데이터가 없으면 아무것도 만들지 않는다.

## 왜

- 디자인 파트가 디자인 시스템을 1팀 파일 Design System 페이지로 옮기면서 컴포넌트 토큰을 따로 두지 않기로 했다(12/8). Figma 무료 플랜은 변수 모드가 하나라 Dark · On Brand 도 빠졌다.
- 같은 옛 토큰이 컴포넌트마다 다른 기본 변수로 갈렸다(`color/text-neutral` → App Bar `gray/900` · Dialog `gray/500` · Button `gray/800` · Chip `gray/700`). 한 이름의 토큰으로 묶어 둘 수 없다.

## 버린 안

- 레포에만 컴포넌트 토큰을 남기고 값을 손으로 맞추기: 원본이 없는 토큰이 생겨 시안이 바뀔 때 따라갈 곳이 없다.
- 옛 디자인 시스템 파일의 라이브러리 변수까지 받아 넣기: 사본이 여럿이고 서로 값이 달라 정본이 없다.

## 다시 열 조건

- 디자인 파트가 1팀 파일에 컴포넌트 · 의미 색 컬렉션을 다시 만들 때
- 다크 모드를 하게 될 때(Figma 요금제 · 모드)
