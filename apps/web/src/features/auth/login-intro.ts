/**
 * 로그인 진입 모션(`LoginIntro`)의 좌표와 시작 시간 — 부품 표(`box` · `delay`)는 디자인 파트가 준 모션 HTML(12/7) 숫자 그대로다.
 * 표의 좌표는 그 HTML 의 393×852 화면 1x 값이고, 시작 시간은 초다. 움직임(키프레임 · 길이 · 이징)은 `globals.css` 의 `--animate-login-*`.
 * 크기 · 자리는 Figma 정지 화면 `3015:120202` 이 정본이라(#244, 디자인 답변 12/11) 표 좌표를 맞춤(`LoginIntroFit`)으로 옮겨 그린다 —
 * 모션 HTML 은 집:로고 비율이 Figma 와 달라 배율 하나로는 둘 다 못 맞추므로 집과 로고를 따로 맞춘다.
 */

/**
 * 장면 = Figma 그래픽 묶음 `Group 2147229798`(240×309, Content 프레임 안 y 173.4). 좌표는 Content 프레임(393×800, 상태 표시줄 아래) 1x.
 * 로고는 묶음보다 넓고 아래로 조금 나온다(시안 그림도 같다) — 배치(가운데 정렬 · 사이 64)는 묶음 높이 309 로 잡는다.
 */
export const LOGIN_INTRO_SCENE = {
  width: 393,
  top: 173.4,
  height: 309,
};

export interface LoginIntroPoint {
  x: number;
  y: number;
}

/** 모션 HTML 좌표의 `from` 점이 Figma 의 `to` 점에 오도록 `scale` 배로 옮긴다 */
export interface LoginIntroFit {
  scale: number;
  from: LoginIntroPoint;
  to: LoginIntroPoint;
}

/**
 * 집(지붕 · 몸체 · 선반 · 폴더 · 카드) — 몸체 왼쪽 위를 Figma 몸체 `Rectangle 1954138019`(227×199, at 82.5,262)에 맞춘다.
 * 배율 = Figma 몸체 폭 227 / HTML 몸체 폭 282. 지붕 · 선반 · 카드도 이 배율로 Figma 그림과 1px 안팎으로 겹친다(2배 그림에서 잼).
 */
export const LOGIN_INTRO_HOUSE_FIT: LoginIntroFit = {
  scale: 227 / 282,
  from: { x: 55, y: 298.75 },
  to: { x: 82.5, y: 262 },
};

/**
 * 로고 — 배율은 HTML 그대로 0.9(315.25 → 283.7, Figma 그림에서 잰 로고 폭 283). 가운데와 위 끝을 Figma 그림에서 잰 자리
 * (x 55.5~338.5 의 가운데 197 · 위 433.5, `3015-120202.png` 2배를 1배로)에 맞춘다. `from` 은 HTML 로고의 가운데(39.5 + 315.25/2) · 위.
 */
export const LOGIN_INTRO_LOGO_FIT: LoginIntroFit = {
  scale: 0.9,
  from: { x: 197.125, y: 515.25 },
  to: { x: 197, y: 433.5 },
};

export interface LoginIntroBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LoginIntroPart {
  box: LoginIntroBox;
  /** 재생 시작부터 이 부품이 움직이기 시작할 때까지(초) */
  delay: number;
}

export const LOGIN_INTRO_ROOF: LoginIntroPart = {
  box: { x: 55, y: 191.25, w: 282, h: 107.75 },
  delay: 0,
};

export const LOGIN_INTRO_BODY: LoginIntroPart = {
  box: { x: 55, y: 298.75, w: 282, h: 247 },
  delay: 0.1,
};

export const LOGIN_INTRO_SHELVES: LoginIntroPart[] = [
  { box: { x: 60.5, y: 393, w: 272.25, h: 7.25 }, delay: 0.3 },
  { box: { x: 60.5, y: 491.75, w: 272.25, h: 7.25 }, delay: 0.38 },
];

export interface LoginIntroFolder extends LoginIntroPart {
  /** 왼쪽 위만 똑바른 폴더, 나머지는 기운 폴더 */
  kind: 'straight' | 'tilt';
  /** 폴더 속 카드가 튀어 오르기 시작할 때(초) */
  cardDelay: number;
}

export const LOGIN_INTRO_FOLDERS: LoginIntroFolder[] = [
  {
    kind: 'straight',
    box: { x: 97, y: 329.75, w: 84.5, h: 80.75 },
    delay: 0.6,
    cardDelay: 0.95,
  },
  {
    kind: 'tilt',
    box: { x: 211, y: 319, w: 84.5, h: 87.25 },
    delay: 0.72,
    cardDelay: 1.07,
  },
  {
    kind: 'tilt',
    box: { x: 97, y: 420.75, w: 84.5, h: 87.25 },
    delay: 0.84,
    cardDelay: 1.19,
  },
  {
    kind: 'tilt',
    box: { x: 211, y: 420.75, w: 84.5, h: 87.25 },
    delay: 0.96,
    cardDelay: 1.31,
  },
];

export const LOGIN_INTRO_LOGO: LoginIntroPart = {
  box: { x: 39.5, y: 515.25, w: 315.25, h: 70 },
  delay: 1.7,
};

/** 카드가 폴더 아래로 삐져나오지 않게 자르는 범위 */
export const LOGIN_INTRO_CARD_CLIP = 'inset(-30% -10% 18% -10%)';
