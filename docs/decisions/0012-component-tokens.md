# 0012 컴포넌트 토큰은 Tailwind 클래스로, 브랜드색 바탕 위 값은 속성 범위로

- 상태: 대체됨: 0015
- 날짜: 2026-12-04 (2026-12-07 받은 토큰으로 고침)
- 정한 곳: 이슈 #31

## 정한 것

- 디자인 시스템 Figma 의 새 컬렉션 **Brand**(브랜드색 별칭) · **Component**(컴포넌트마다 색 · 크기 · 반경)를 `tokens.css` 에 넣는다. 생성기는 `build-tokens.ts` · `token-names.ts` 그대로다.
- 디자이너가 적는 웹 이름(`codeSyntax.WEB`)이 있으면 그 이름이 앞선다. 없으면 컬렉션 규칙으로 만든다:
  - Color `primary/500` → `--color-primary-500` → `bg-primary-500` (#46 에서 정함)
  - Brand `primary/normal` → `--brand-primary-normal` (`:root` 변수만 — 컴포넌트는 Component 토큰을 거쳐 쓴다)
  - Component 색 `color/action` → `--color-action` → `bg-action` · `text-text-strong` · `border-border`
  - Component 숫자는 Figma 쓰임 범위(scopes)로 Tailwind 이름공간을 고른다. 이름은 시안 이름 그대로 붙인다.
    - CORNER_RADIUS `button/radius` → `rounded-button-radius`
    - WIDTH_HEIGHT `button/height-large` → `h-dimension-button-height-large`
    - GAP `button/padding-large` → `px-button-padding-large`
    - STROKE_FLOAT `field/border` → `border-width-field-border`
    - 범위를 정하지 않은 숫자(ALL_SCOPES)는 크기로 본다. 그 밖의 범위면 생성기가 멈춘다.
- Component 의 **On Brand** 모드(오렌지 바탕 위 값)는 `[data-tone='on-brand']` 블록에 Default 와 다른 값만 쓴다. 오렌지 바탕 요소에 `data-tone="on-brand"` 를 걸면 그 안의 컴포넌트가 바뀐다. Dark 를 `[data-theme='dark']` 로 둔 것과 같은 모양이다.
  - On Brand 값이 `0` 인 숫자는 디자이너가 아직 안 채운 값으로 보고 넘긴다(2026-12-07 받은 토큰에서 6개 — `bottom-nav/item-size` · `bottom-nav/radius` · `chat-bubble/radius` · `source-card/radius` · `chat-input/radius-multiline` · `chat-input/send-radius`).
- 효과 스타일 `Glass/*` 는 그림자 `shadow-glass-*` 와 배경 흐림 `backdrop-blur-glass-*` 로 나눈다. 흐림 값은 Figma 값의 반이다(Dev Mode 가 내는 CSS 와 같게).

## 왜

- 시안이 아직 임시다. 컴포넌트가 값을 토큰으로만 쓰면, 시안이 바뀌어도 토큰을 다시 받는 것으로 끝난다.
- C-56 은 임의값과 `var(--…)` 직접 참조를 막는다. 그래서 크기 · 반경도 변수가 아니라 클래스로 만든다.
- 이름공간을 쓰임 범위로 고르면 반경은 `rounded-*`, 높이는 `h-dimension-*` 에만 생긴다. 간격 클래스와 섞여도 엉뚱한 조합이 잘 생기지 않는다.
- 2026-12-07 받은 Component · Brand 변수에 웹 이름이 하나도 없다. 디자인 파트가 적어 주면 그 이름이 앞서므로 규칙은 빈칸을 채울 뿐이다.

## 버린 안

- 크기 · 반경은 CSS 변수로 쓰기(`h-(--button-height-large)`, 이슈 계획의 첫 추천): C-56 과 부딪힌다. 없는 이름을 써도 린트가 못 잡는다.
- 컴포넌트마다 `onBrand` props: 26종 모두에 props 가 생기고, 바탕 안 자식까지 일일이 넘겨야 한다.
- Brand 를 Tailwind 색으로: 컴포넌트가 Component 토큰을 건너뛰고 브랜드색을 바로 쓰게 된다.

## 다시 열 조건

- 디자인 파트가 Brand · Component 에 웹 이름을 적기 시작할 때 — 클래스 이름이 바뀌니 쓰는 곳을 같이 고친다.
- On Brand 의 `0` 값이 채워질 때 — 넘기는 규칙을 지운다.
- Dark 모드를 켜는 방식이 정해질 때 — On Brand 와 겹치는 범위를 다시 본다.
