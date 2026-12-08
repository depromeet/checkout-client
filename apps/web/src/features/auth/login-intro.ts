/**
 * 로그인 진입 모션(`LoginIntro`)의 좌표와 시작 시간 — 디자인 파트가 준 최종안의 숫자 그대로다.
 * 좌표는 시안 393×852 화면의 1x 값이고, 시작 시간은 초다. 움직임(키프레임 · 길이 · 이징)은 `globals.css` 의 `--animate-login-*`.
 */

/** 그래픽이 있는 띠(y 191.25 ~ 585.25)만 장면으로 자른다. 그래픽은 중심(197, 388) 기준 0.9배 */
export const LOGIN_INTRO_SCENE = {
  width: 393,
  top: 191.25,
  height: 394,
  originX: 197,
  originY: 388,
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
