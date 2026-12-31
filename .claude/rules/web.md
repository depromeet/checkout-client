---
paths:
  - 'apps/web/**'
---

# 웹 (apps/web)

`docs/code-standards.md` 에서 웹 몫을 한 줄씩 뽑은 색인이다. 번호는 장부 번호다. **이유와 코드 예시는 장부의 그 번호에 있다** — 판단이 애매하면 장부를 연다.
옆 파일의 모양을 따르되, 옆 파일이 아래 기준과 다르면 기준을 따른다.

## 만질 파일 → 장부 번호

고치기 전에 그 파일 줄의 번호를 장부에서 연다. 여러 줄에 걸리면 모두 본다.

| 만질 파일                                  | 장부 번호                                                           |
| ------------------------------------------ | ------------------------------------------------------------------- |
| 모든 `.tsx`                                | C-13 · C-18 · C-19 · C-20 · C-21 · C-42 · C-43                      |
| `<기능>-api.ts` · `api/*.schema.ts`        | C-26 · C-51 · C-52 · C-53                                           |
| `<기능>-queries.ts`                        | C-23 · C-24 · C-26 · C-27                                           |
| 화면 컴포넌트 (`features/**` · `page.tsx`) | C-14 · C-16 · C-17 · C-22 · C-25 · C-55 · C-65 · C-66 · C-67 · C-68 |
| 공용 `src/components/`                     | C-47 · C-57 · C-58 · C-59 · C-60 · C-61 · C-62                      |
| 테스트 (`*.test.ts(x)` · `e2e/`)           | C-33 · C-34 · C-35 · C-36 · C-37 · C-44 · C-45 · C-46 · C-49        |
| 스타일 (클래스 · `globals.css`)            | C-30 · C-56                                                         |

## Next 16 · cacheComponents

- API 가 학습한 Next 와 다르다. `apps/web/node_modules/next/dist/docs/` 의 해당 문서를 먼저 읽는다.
- 요청마다 달라지는 데이터(캐시하지 않은 fetch, `cookies()` · `headers()` · `searchParams`)는 `<Suspense>` 안에서 읽는다.
- 캐시할 것은 `'use cache'` 로 표시한다. 사용자별 데이터는 캐시하지 않는다. 일반 `'use cache'` 안에서 `cookies()` · `headers()` 를 직접 부르지 않는다.
- 화면을 숨겼다 다시 보여 줄 때 상태가 유지된다(Activity). 숨겨질 때 정리가 필요한 효과는 정리 함수를 둔다.

## 배치

- 기능 코드는 `src/features/<도메인>/` 안에 먼저 둔다. 두 기능 이상이 실제로 같이 쓰면 `src/lib` · `src/components` 로 올린다. 시안의 공용 컴포넌트 · 아이콘은 처음부터 `src/components/` — 시안 세트마다 폴더(`button/Button.tsx`), 아이콘은 `icons/` (C-06).
- `page.tsx` · `layout.tsx` 는 서버에서 정할 응답(`redirect` · `notFound` · 메타데이터) · 화면 틀 · 조회 경계만. 상태·핸들러는 기능 컴포넌트로, 파일을 나누려고 서버 페이지를 만들지 않는다 (C-14).
- 순수 함수는 기능 폴더의 `utils.ts` 하나에 모은다. 새로 만들기 전에 있는 것을 찾고, 이름은 같고 동작이 다른 함수를 두지 않는다 (C-07 · C-08).
- 묶음 `index.ts` 를 만들지도 거치지도 않는다 — 정의된 파일을 `@/` 로 바로 가져온다 (C-10).
- 날짜 · 날 수 · 자정은 한국 시간으로, `@/lib/korea-date` 로만 만든다 — `getDate` · `getMonth` · `setHours` 로 기기 날짜를 읽지 않는다 (C-64).
- 경로 문자열은 상수 한 곳에서 꺼낸다. 경로·쿼리 키·응답 필드를 바꾸면 쓰는 곳 — 문자열로 경로를 판정하는 `proxy.ts` `matcher` 까지 — 을 같은 PR 에서 함께 고친다 (C-11).
- 뜻이 있는 값은 이름 붙은 상수(`UPPER_SNAKE_CASE`)나 유니온으로 (C-54 · C-38).
- 폴더·파일은 kebab-case, 컴포넌트 파일은 컴포넌트 이름(`ItemCard.tsx`), 훅 파일은 훅 이름(`useItems.ts`) (C-38).
- 의존성을 새로 더하면 `docs/decisions/` 에 결정 기록을 같이 남긴다 (C-41).

## 컴포넌트

- 컴포넌트는 파일당 하나, 파일 이름과 같게. 내보내지 않는 하위 컴포넌트도 별도 파일로. 스토리 파일(`*.stories.tsx`)은 CSF 대로 스토리 여러 개 (C-13).
- 따로 바뀌는 일이 섞였거나 · 다른 곳에서도 쓰거나 · 일부에서만 쓰는 상태가 있을 때만 나눈다. 길이 · 시험 편의 · 조회와 그리기 떼기는 나눌 이유가 아니다. boolean props 가 늘면 조합으로 (C-55).
- 컴포넌트 안에서 `queryKey` · `queryFn` · `mutationFn` 을 새로 쓰지 않고 기능 폴더의 것을 직접 부른다(팩토리를 펼쳐 `select` · 다시 받기 · `skipToken` 만 바꾸는 것은 됨). 시험하려고 props 만 받는 안쪽 컴포넌트를 만들지 않는다 (C-16).
- 조회 컴포넌트는 `useSuspenseQuery` 로 성공 화면만 그리고 `return` 은 하나. 빈 상태 · 뮤테이션 상태는 틀 안에서 가른다. 입력이 생겨야 시작하는 조회 · 폴링, 경계 밖 틀의 캐시 읽기 · 실패해도 화면을 막지 않는 보조 조회, 틀도 값을 봐야 하는 주 조회 · 함께 받는 무한 목록 여럿(한 곳에서 받아 props 로)만 `useQuery` — 받기 전 · 실패 때 그리는 것을 주석으로 (C-17).
- 로딩 · 에러 경계(`QueryBoundary`)는 따로 실패해도 나머지를 쓸 수 있는 영역마다 부르는 쪽이 둔다. 틀(제목 · 탭)은 경계 밖, 페이지 전체를 감싸지 않는다. 예외로 레이아웃의 화면 입구는 실패만 받는 `QueryErrorBoundary` 로 페이지 전체를 감싼다 (C-17).
- `useEffect` 는 외부 이벤트·타이머·서드파티·포커스/스크롤에만. 폼 처음 값은 `defaultValues` 로. 그리는 중에 이동 · `window` 읽기 · 저장소 쓰기를 하지 않는다. 사용자 동작에 따른 일은 핸들러에서, 의존성 규칙은 끄지 않는다. 배열은 직접 바꾸지 않고 복사본으로. 폴링 응답마다 할 일(다른 캐시 고치기 · 알림)은 쿼리 캐시 구독 콜백에서, 두 번 돌아도 결과가 같게 (C-18).
- 중첩 삼항 대신 변수나 `Record` 매핑. `&&` 앞에는 boolean 만 — `count > 0 &&`. 조회의 로딩 · 실패 · 빈 상태를 삼항 사슬로 가르지 않는다 (C-19). 메모이제이션은 세 경우(느린 계산 · `memo` 자식에 넘김 · 다른 훅의 의존값 · 참조 비교)만, 쓰면 이유 주석 (C-20).
- 핸들러는 `handle` + 동사(+ 명사), 이벤트 props 는 `on` + 동사, Props 타입은 `<컴포넌트>Props`. 핸들러는 한 줄이면 그 자리에, 두 줄·비동기면 함수로. Next 파일 · 스토리 파일(`export default meta`) 밖은 named export (C-21).
- 창은 부모가 연다 — 대상이 있으면 `useState<T | null>` 로 대상이 있을 때만 그리고, 대상이 없는 확인 창은 `useState(false)` 를 `open` 으로. 닫기는 `onOpenChange` (C-22).
- 폼은 칸마다 에러 문구 · 칸 사이 조건이 있으면 React Hook Form + Zod, 칸 하나 · 독립이면 `useState` + `utils.ts` 순수 검사. 검사 결과는 칸 아래 안내 줄로, 빈 칸 필수 값은 `z.input` 으로 (C-65).
- 삭제 · 탈퇴 · 동의 철회처럼 되돌릴 수 없는 작업은 공용 `Dialog` 로 확인받는다. 문구 · 버튼 모양은 시안 (C-66).
- 왼쪽 위 `<` · [취소]처럼 들어온 화면으로 돌아가는 버튼은 `<Link>` · `router.push` 대신 `goBackOrReplace`(`@/lib/history`) — 새로 열면 뒤로 갔을 때 방금 나온 화면으로 다시 들어간다 (C-67).

## 공용 컴포넌트 (`src/components/`)

- 시안 컴포넌트 세트 하나 = 코드 컴포넌트 하나. 시안 변형 속성은 같은 이름의 유니온 props, 상태 속성은 HTML · ARIA 상태로. 변형 props 기본값은 시안의 기본 변형 (C-57).
- HTML 요소 하나를 감싸면 `ComponentProps<'요소'>` 를 받아 펼친다. 아이콘만 있는 버튼은 `aria-label` 필수 (C-58).
- 내용 · 본문은 `children`, 아이콘은 `icon`(`ComponentType`), 아이콘이 아닌 앞뒤 꾸밈만 `leading` · `trailing`, 다른 자리는 자리 이름 슬롯 (C-59). `className` 은 자리 잡기만, `cn(컴포넌트, className)` (C-60).
- 칸이 여럿인 컴포넌트는 부모가 `value` 를 쥐고 칸은 별도 파일 — 점 표기 금지 (C-61). 값을 바꾸면 `value` · `onValueChange` (C-62).
- 칸 컴포넌트 · 테스트 · 스토리(`*.stories.tsx`)는 세트 폴더 안에, `index.ts` 없이 파일까지 가져온다. 테스트는 동작이 있는 컴포넌트만 — 모양은 Storybook 스토리로, 시안 변형 하나 = 스토리 하나 · 시안 문구 (C-47 · 결정 기록 0009 · 0010).

## 서버 데이터 (React Query)

- 쿼리 키와 조회는 `<기능>Queries` 의 `queryOptions` 팩토리 하나로, 무효화도 그 키로. 키에 `null` 대신 `skipToken`, `queryFn` 은 값만 돌려준다(폴링 결과로 다른 캐시를 고치는 일은 C-18 의 캐시 구독). 이어 불러오는 목록은 `infiniteQueryOptions` + `useSuspenseInfiniteQuery`. 키는 `[기능, 자원 이름, 값]` + 묶음 키(`lists` · `details`), 여러 기능이 고치는 키는 `lib/query/item-cache-keys.ts` (C-23).
- 서버를 바꾸는 요청은 `useMutation`, 진행 · 실패는 `isPending` · `isError` 로(`useState` 복사 금지). 무효화는 뮤테이션 훅의 `onSuccess`, 창 닫기 · 토스트 · 이동은 부르는 쪽 `mutate(vars, { onSuccess })`. 연속 요청만 `mutateAsync` + `try/catch`. 훅 파일에 토스트 · `router` 를 두지 않는다. 훅 이름은 `use` + 동사 + 명사 (C-24).
- 뮤테이션 실패는 화면에 닿는다 — 훅 `onError` 는 캐시 맞추기만, 안내는 시안 자리에 화면이 그린다. 결과 전에 화면이 사라질 수 있으면 뮤테이션 캐시 구독 · `mutateAsyncOnce` 로 받는다 (C-25).
- 전역 스토어를 들이지 않는다. 서버 값은 React Query, 화면 값은 `useState` · URL · Context. 모듈 전역 변수에 상태를 두지 않는다 — 진행 중 뮤테이션은 `useMutationState`(콜백 안에서는 `getMutationCache().findAll`), 보내는 순서는 `scope`, 남은 요청을 보고 정할 일은 뮤테이션 캐시에서 센다 (C-27).
- 응답 타입은 Zod 스키마에서 `z.infer` 로, 스키마는 `features/<도메인>/api/` 에 엔드포인트당 파일 하나 (C-51).
- 서버 API 는 `@/lib/api` 의 `api.get(path, schema, { signal })` 로만 — `fetch` 직접 금지 (C-52).
- 화면을 새로 만들거나 화면의 첫 조회(`useSuspenseQuery`)를 바꾸면 경로 표 `features/navigation/route-prefetch.ts` 의 그 경로 줄을 같이 고친다. 화면에서 미리 받는 코드를 따로 쓰지 않는다 (C-68).
- 서버 호출은 `<기능>-api.ts`, 조회 팩토리 · 뮤테이션 훅은 `<기능>-queries.ts`, 스키마는 `api/*.schema.ts`. 조회만 감싸는 훅은 만들지 않는다 (C-26). 서버에서 미리 받지 않고 경계 안은 브라우저에서만 그린다 (C-17).
- 권한 분기는 서버 값을 믿고 `canXxx()` 순수 함수 + 테스트로 (C-28).
- 외부 링크는 `rel="noopener noreferrer"`, 저장한 URL 은 `http(s):` 만, 사용자 글을 HTML 로 실행하지 않는다 (C-53).

TanStack Query v5 에서 헷갈리는 것 — 장부 기준이 아니라 라이브러리 사실이다(`@tanstack/query-core` 5.107 타입).

- `isLoading` 은 `isPending` 이 아니다. `isLoading` = 첫 조회가 도는 중(`isFetching && isPending`)이고, `skipToken` 으로 꺼 둔 조회는 `isPending` 이 `true` 인 채 `isLoading` 은 `false` 다.
- 쿼리 옵션에는 `onSuccess` · `onError` · `onSettled` 콜백이 없다 — 뮤테이션에만 있다. 조회 결과마다 할 일은 C-18 의 캐시 구독.
- `mutationFn` 은 `(variables, context)` 로 불린다. 인자가 하나 이하인 함수는 그대로 넘겨도 된다(`mutationFn: retryItem`). 둘째 인자를 받는 함수는 context 와 타입이 안 맞아 타입 검사가 막으니 `mutationFn: () => openItem(itemId, { entryPath: 'DETAIL' })` 처럼 감싼다 — 둘째 인자가 `unknown` 같은 넓은 타입이면 막히지 않으니 그때도 감싼다.

## 스타일

- Tailwind. 조건부 클래스는 `cn()` (`@/lib/cn`) 으로 합친다 (C-30). 클래스 순서는 Prettier 가 정렬한다.
- 색 · 간격 · 반경 · 그림자 · 글자 · 크기는 시안 이름 그대로인 토큰 클래스로(`p-16` · `bg-gray-50` · `typo-body-1-normal-bold` · `size-dimension-24`). 임의값 · `var(--…)` 직접 참조 금지, `tokens.css` 는 생성 파일. 없는 토큰 클래스(`max-w-dimension-*`)는 Tailwind 가 오류 없이 무시한다 — 처음 쓰는 이름은 `tokens.css` 에서 확인하고, `pnpm check:tokens` 가 막는다 (C-56).

## 접근성

- 누르는 것은 `<button type="button">` · `<Link>`. `<div onClick>` 금지, 아이콘만 있는 버튼은 `aria-label`. 이동은 `<Link>`, 동작만 `<button>` (C-42, 앞부분은 린트가 막음).
- `outline-none` 을 쓰면 `focus-visible:` 표시를 대신 준다. 글자 대비 4.5:1 이상 — 시안 색이 못 미치면 색을 바꾸지 않고 디자인 파트에 알림. 입력 칸은 `<label>` 과 연결, 바뀌는 안내는 `aria-live` (C-43).

## 테스트

- 층은 "무엇이 깨질 수 있나"로 — 로직·분기는 `utils.ts` 단위, 상태별 그리기·누르기는 컴포넌트 테스트(조회는 캐시에 `setQueryData` 로 심고 뮤테이션 훅만 `vi.mock`, 안쪽 컴포넌트를 나누지 않음), 실제 API 와 맞물리는 정상 흐름은 진짜 서버 확인, 진짜 시스템에서만 깨지는 것만 E2E. 쿼리 훅 자체는 테스트하지 않는다. 연타 · 실패 순서로 갈리는 것은 상태 + 사건 순수 함수로 단위에서 재현하고, 순서 보장은 라이브러리에 맡기되 그 전제를 주석으로 (C-44 · C-37).
- 소스 옆 `*.test.ts(x)`, E2E 만 `e2e/` (C-33). 새 테스트 파일 첫 주석에 `// 잡으려는 실패:` — 여럿이면 나열, `it` 하나는 실패 하나 (C-34).
- 버그엔 실패하고 리팩터엔 살아남는 테스트만. 권한·금액 분기는 소스를 깨뜨려 실패 확인 (C-46). 꼭 쓸 것·생략할 것 (C-47).
- 흉내는 기본 없음 — `vi.mock` 은 뮤테이션 훅(불렀나 · 상태에 따른 그리기)에만, 조회는 캐시에 심는다, 네트워크 층(`fetch`)은 서버 API 가 아직 없을 때만 (C-35). 응답 모양 테스트 데이터는 그 스키마로 `parse` 해서 만든다 (C-45).
- E2E 는 우리 서버 응답을 흉내 내지 않는다. 외부 경계(결제·메일·외부 로그인·시간)만 (C-37).
- 리팩터 전에 지금 동작을 테스트로 묶는다 (C-48). 실행 출력에 경고·에러 0 (C-49).
- 셀렉터는 `getByRole` · 이름이 먼저. 보이는 것을 역할 · 이름으로 못 찾으면 화면을 고친다 (C-36).
