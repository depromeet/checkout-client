# 0028 앱(React Native) 디자인 토큰은 웹 토큰 생성기가 같은 JSON 에서 함께 만들어 `@checkout/shared` 로 내보낸다

- 상태: 제안
- 날짜: 2026-12-22
- 정한 곳: 이슈 #372

## 정한 것

- 웹 토큰 생성기(`apps/web/src/styles/tokens/build-tokens.ts`)가 `tokens.css` 와 함께 앱용 `packages/shared/src/design-tokens.ts` 도 만든다. 앱은 `@checkout/shared` 의 `designTokens` 로 가져온다. 명령은 그대로 `pnpm --filter @checkout/web tokens` 하나다.
- 원본(`figma-tokens.json`) · 이름 규칙(`token-names.ts`)은 웹 폴더에 그대로 둔다. 앱 출력은 `app-tokens.ts` 가 같은 이름 규칙으로 만든다.
- 키는 웹 클래스에서 앞말을 뗀 것이다 — `bg-gray-900` → `colors['gray-900']`, `p-16` → `spacing['16']`, `typo-heading-2-bold` → `typography['heading-2-bold']`. 시안 · 웹 코드에서 본 이름을 앱에서 그대로 찾는다.
- 값은 RN 단위로 바꾼다. 다른 변수를 가리키는 색은 실제 값으로 풀고, `opacity` 는 0~1, 자간은 웹 em × 글자 크기(pt, 소수 둘째 자리)다. 굵기는 `'600'` 같은 글자다.
- 넣는 것은 원색 · 의미 색(Light) · 숫자 토큰(Scale) · 글자 스타일 · 그림자다. 그림자는 RN 스타일에 바로 넣는 글자다 — Normal · Spread 는 `boxShadow` 에 쓰는 `shadow`, Drop 은 `filter` 에 쓰는 `dropShadow`. 유리 효과와 글꼴 이름은 넣지 않는다.
- 앱 화면이 꼭 `designTokens` 에서 꺼내는 것은 색 · 글자 · 그림자다. 간격 · 반경 · 크기는 토큰 단계에 있는 값을 숫자로 바로 쓴다(`padding: 16`).

## 왜

- 앱은 웹뷰 셸이라(0019) 화면 대부분이 웹 토큰을 그대로 쓴다. 그런데 공유 시트(#328)처럼 RN 이 직접 그리는 화면은 Tailwind CSS 를 읽지 못해서 토큰 값을 손으로 옮겨 적고 있었다. Figma 토큰이 바뀌면 웹만 바뀌고 앱은 어긋난다.
- 같은 JSON · 같은 이름 규칙에서 두 출력을 만들면 Figma 토큰이 바뀔 때 명령 한 번으로 웹과 앱이 같이 바뀐다. 시험(`app-tokens.test.ts`)이 생성 파일이 JSON 과 같은지, 색 · 그림자가 `tokens.css` 와 같은지 본다.
- 앱은 이미 `@checkout/shared` 를 쓰고 있어서 새 의존성 · Metro 설정이 필요 없다.
- RN `boxShadow` 는 웹과 같은 글자를 받아서 그림자 값을 그대로 쓸 수 있고, 쓰는 화면이 이미 있다(#328 토스트의 `shadow-normal-medium`).
- Drop 그림자는 RN `filter` 가 쉼표로 이은 겹을 읽지 못해 겹마다 `drop-shadow()` 로 감싼다. RN 0.88.2 에서 iOS 는 이 필터를 기본 설정으로 그리지 않고(`enableSwiftUIBasedFilters` 꺼짐) Android 는 12 이상만 그린다 — 쓰는 화면이 생기면 두 기기에서 먼저 본다.
- 유리 효과는 RN 에 배경 흐림 스타일이 없어서 뺀다. 글꼴은 앱에 Pretendard 를 넣을지부터 따로 정한다.

## 버린 안

- 원본 · 생성기를 새 공용 패키지(`packages/design-tokens`)로 옮기기: 구조로는 깔끔하지만 웹 토큰 미리 보기 스토리 · `cn.ts` · `pnpm check:tokens` · 문서의 경로와 공용 tsconfig(`noUncheckedIndexedAccess`) 대응까지 바뀐다. 앱이 RN 으로 그리는 화면이 공유 시트 하나라 얻는 것보다 바뀌는 곳이 많다.
- 앱 코드에 값을 손으로 옮겨 적기(지금까지): Figma 가 바뀌면 웹과 어긋나고, 어긋났는지 알려 주는 것이 없다.
- 간격 · 반경 · 크기까지 `designTokens` 로 꺼내게 하기: 이름이 곧 값이라(`spacing['16']` = 16) Figma 가 바뀌어도 따라올 값이 없고 코드만 길어진다. 앱에는 `pnpm check:tokens` 같은 검사가 없어 리뷰로만 지켜진다.
- 공용 컴포넌트까지 함께 쓰기(react-native-web · 범용 UI 라이브러리): 웹 컴포넌트 · Storybook 을 다시 만들어야 한다. 토큰만 함께 쓴다.

## 다시 열 조건

- 앱이 RN 으로 그리는 화면이 늘어 Drop 그림자 · 글꼴 · 공용 RN 컴포넌트가 필요해질 때
- 토큰을 웹 밖(다른 앱 · 디자인 도구)에서도 읽게 되어 원본을 웹 폴더에 두기 어려워질 때
- 다크 모드를 하게 될 때(0016) — 앱 토큰도 모드를 나눠야 한다
