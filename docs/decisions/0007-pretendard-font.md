# 0007 글꼴은 Pretendard 를 npm 패키지의 dynamic subset 으로 싣는다

- 상태: 제안
- 날짜: 2026-11-30
- 정한 곳: 이슈 #8

## 정한 것

- 웹 글꼴은 시안(Figma 글자 스타일)이 쓰는 Pretendard 다. npm `pretendard` 패키지(OFL-1.1)를 들이고, `app/layout.tsx` 에서 패키지의 `pretendardvariable-dynamic-subset.css` 를 불러온다.
- `--font-sans` 는 `'Pretendard Variable'` 이다. 고정폭 글꼴(`--font-mono`)은 시안에 없어 지금의 Geist Mono 를 둔다.

## 왜

- 글꼴 파일을 우리 배포에서 준다 — 앱 웹뷰가 외부 글꼴 서버를 기다리지 않고, 버전이 잠금 파일에 남는다.
- 한글 글꼴 전체는 무겁다. dynamic subset 은 글자 범위별로 92 조각으로 나뉘어, 화면에 나온 글자의 조각만 받는다.

## 버린 안

- CDN(jsDelivr) 스타일시트 링크 — 의존성은 없지만 외부 요청이 생기고 버전이 코드에 고정되지 않는다.
- `next/font/local` 로 가변 글꼴 한 파일 — 미리 받기(preload)는 되지만 한 파일(약 2MB)을 통째로 받는다.

## 다시 열 조건

시안 글꼴이 바뀌거나, 첫 화면 글꼴 깜빡임(swap)이 문제로 보고되면.

관련 기준: `docs/code-standards.md` C-41 · C-56
