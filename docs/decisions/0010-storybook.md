# 0010 공용 컴포넌트의 모양은 Storybook 으로 보고, 스토리를 실제 브라우저에서 테스트로도 돌린다

- 상태: 제안
- 날짜: 2026-12-02
- 정한 곳: 이슈 #18

## 정한 것

- 웹(`apps/web`)에 Storybook 10.6 을 들인다 — `storybook` · `@storybook/nextjs-vite`(Next 를 Vite 로 그리는 프레임워크) · `@storybook/addon-vitest`. 브라우저 테스트용 `@vitest/browser` · `@vitest/browser-playwright` 는 지금 vitest(5.1.0)와 같은 판으로 고정한다.
- 스토리는 컴포넌트 폴더 안 `*.stories.tsx`(0009). 시안 변형 하나 = 스토리 하나(C-57), 문구는 시안 문구.
- 설정은 `apps/web/.storybook/` — 앱과 같은 글꼴(Pretendard) · 토큰 CSS(`globals.css`)를 싣는다.
- 토큰 페이지는 지웠던 `/design-system` 미리 보기(#9)의 토큰 칸을 `src/styles/tokens/preview/` 로 옮겨 스토리 하나로 그린다. 운영 숨김(`getDeployEnv`) · 예시 칸은 되살리지 않는다.
- 스토리는 테스트로도 돈다 — `pnpm --filter @checkout/web test:stories`(Vitest 브라우저 모드 · Chromium). 모든 스토리가 그려지는지, `play` 가 있는 스토리는 그 확인까지.
  - jsdom 이 흉내만 내는 것만 `play` 로 본다: Dialog · BottomSheet 가 진짜 모달(`:modal`)로 뜨고 포커스가 안으로 들어가며 닫으면 연 버튼으로 돌아오는지, 탭의 좌우 화살표.
  - Esc 는 못 본다 — 스크립트가 만든 키 입력에는 브라우저가 `cancel` 을 보내지 않는다. Esc → `onOpenChange` 는 단위 테스트(`Dialog.test`)가 본다.
- `pnpm test` 는 지금처럼 jsdom 단위 · 통합 테스트만(`--project unit`). 스토리 테스트는 `.github/workflows/storybook.yml` 의 `stories` 작업에서 돈다.
- 실행: `pnpm --filter @checkout/web storybook`(http://localhost:6006) · 빌드 `build-storybook`(결과 `storybook-static/` 은 커밋하지 않는다).
- 배포는 **Chromatic** — `.github/workflows/storybook.yml` 의 `chromatic` 작업이 올린다. 한 번에 셋이 돈다: 브랜치 · PR 마다 Storybook 주소(Publish) · 바뀐 스토리 사진 비교(UI Tests, TurboSnap 으로 바뀐 파일이 닿는 스토리만) · 디자이너가 스토리 위에 댓글 · 승인(UI Review).
  - UI Tests 는 처음에 PR 을 막지 않는다(`exitZeroOnChanges`). 컴포넌트가 임시 시안 값이라 바뀔 때마다 승인만 한다 — 시안이 디자인 시스템에 등록되면 빼고 필수 검사로 건다.
  - `test:stories`(동작 — 모달 · 포커스 · 키보드)와 Chromatic UI Tests(모양 — 색 · 간격 · 글자)는 겹치지 않는다. C-47 "동작은 테스트, 모양은 스토리"의 모양 쪽을 기계가 본다.
  - 토큰은 레포 Secrets `CHROMATIC_PROJECT_TOKEN`. 없으면 워크플로가 건너뛰고, 포크 PR 에서는 돌지 않는다. 액션은 SHA 로 고정(v18.14.6, 7일 지난 판).
- 두 작업은 **스토리가 가져다 쓰는 경로가 바뀔 때만** 돈다(PR · `dev` push 모두, #27) — 컴포넌트 · `src/lib/cn.ts` · 토큰 · `globals.css` · Storybook · 빌드 · 시험 설정 · 잠금 파일. `next.config` 는 기능 PR 이 rewrites · 라우트로 자주 고쳐서 넣지 않는다 — images · compiler 처럼 그리기에 닿는 설정을 바꾸면 손으로 돌린다. 목록은 워크플로 `paths`.
  - 그 밖의 커밋은 스토리 모양이 같아서 Chromatic 은 가장 가까운 조상 빌드를 기준으로 그대로 쓴다. `dev` push 를 늘 돌릴 필요가 없다.
  - 스토리가 새 경로를 가져다 쓰기 시작하면 `paths` 두 목록에 같이 더한다. 놓친 것 같으면 Actions 화면에서 손으로 돌린다(`workflow_dispatch`).
  - `dev` push 는 커밋마다 실행 묶음을 나눈다 — 같은 묶음이면 연달아 병합될 때 대기 중인 실행이 다음 실행에 밀려 취소돼 그 병합의 기준 빌드가 빠진다.
  - UI Tests 를 필수 검사로 걸 때는 `paths` 를 작업 안의 판단으로 옮긴다 — 워크플로가 건너뛰어지면 필수 검사가 '대기'로 남아 병합이 막힌다.

## 왜

- 0009 · C-47 이 공용 컴포넌트의 모양을 테스트가 아니라 스토리로 보기로 했고, 지금은 모양을 볼 곳이 없다(미리 보기 페이지는 #13 에서 지웠다).
- `@storybook/nextjs-vite` 는 `next/link` · `next/image` 같은 Next 컴포넌트를 그대로 그리고, 웹이 이미 쓰는 Vite · Vitest 위에서 돈다. 웹팩판(`@storybook/nextjs`)보다 빠르고 설정이 겹치지 않는다.
- Dialog · BottomSheet 단위 테스트는 jsdom 에 `showModal` 이 없어 흉내로만 본다 — `showModal()` 을 `show()` 로 바꿔도 통과한다. 스토리 테스트는 이것을 잡는다(바꾸면 두 스토리가 실패하는 것을 확인했다).
- 10.6 은 Next 16 · React 19 · Vite 8 · Vitest 5 를 지원한다. 11.0.0 은 12/1 공개라 7일 설치 제한(`minimumReleaseAge`)에 걸린다.

## 버린 안

- `@storybook/nextjs`(웹팩): 웹 빌드는 Turbopack, 테스트는 Vite 라 웹팩 설정을 하나 더 들고 가게 된다.
- 스토리 테스트를 `pnpm test` 에 같이 넣기: 모든 개발자 · CI `verify` 작업에 브라우저 설치가 필요해진다.
- 시각 비교를 처음부터 PR 필수 검사로: 시안이 아직 임시라 기준 사진이 자주 바뀐다 — 결과만 보고 막지는 않는다(위).
- 모든 PR · `dev` push 에서 돌리기(처음 방식): 디자인 시스템을 안 건드리는 PR(로그인 · API · 라우팅)에도 Storybook 빌드 · Chromium 시험이 붙어 시간이 들고 PR 검사 줄이 늘어난다. 모양이 바뀔 수 없는 커밋이라 얻는 것이 없다.
- 배포를 Vercel 별도 프로젝트로: PR 미리보기는 되지만 Storybook 전용 기능(바뀐 스토리 사진 비교 · 디자이너 리뷰)이 없고, 컴포넌트를 안 바꾼 PR 도 매번 빌드된다. 작업자가 써 온 도구라 익숙하다.
- GitHub Pages: PR 미리보기가 없다.
- 운영 숨김이 있는 미리 보기 페이지로 되돌리기: 사용자 결정으로 지웠다(#13).

## 다시 열 조건

- Storybook 11 로 올릴 때(7일 뒤) — 설정 · 애드온 이름이 바뀌었는지 본다.
- Chromatic 무료 한도(월 사진 수)를 넘기 시작할 때 — 찍는 크기 · 브라우저를 줄이거나 Vercel 정적 배포로 옮긴다.
- 시안이 디자인 시스템에 등록될 때 — UI Tests 를 필수 검사로(`paths` 를 작업 안의 판단으로 옮긴 뒤).
- 남은 경고: `vite-plugin-storybook-nextjs` 가 딸고 오는 `tsconfck` 가 TypeScript ^5 를 요구한다(레포는 6.0.3). 지금 실행 · 빌드 · 테스트는 문제없다 — 깨지면 이 판부터 본다.

관련: 결정 기록 0009 · 장부 C-41 · C-47
