// 잡으려는 실패: 카카오 로그인을 마친 뒤 원래 보던 곳으로 못 돌아옴, 다른 사이트 주소를 next 로 실어 보냄,
// 로그인 실패 안내 뒤 주소에서 error 를 지우며 next 까지 지움 · 빈 ? 를 남김,
// 진입 모션 부품이 Figma 정지 화면 자리에서 벗어남(장면 위쪽을 빼지 않음 · 폭과 높이 기준을 바꿔 씀 ·
// 집과 로고를 한 배율로 줄여 집이 시안보다 큼)
import { describe, expect, it } from 'vitest';

import {
  LOGIN_INTRO_BODY,
  LOGIN_INTRO_HOUSE_FIT,
  LOGIN_INTRO_LOGO,
  LOGIN_INTRO_LOGO_FIT,
  LOGIN_INTRO_ROOF,
  LOGIN_INTRO_SCENE,
} from '@/features/auth/login-intro';
import {
  toKakaoLoginPath,
  toLoginIntroStyle,
  withoutLoginErrorPath,
} from '@/features/auth/utils';

describe('toKakaoLoginPath', () => {
  it('돌아갈 곳을 next 로 싣는다', () => {
    expect(toKakaoLoginPath('/items')).toBe('/auth/kakao/login?next=%2Fitems');
  });

  it('돌아갈 곳이 안전하지 않으면 next 를 붙이지 않는다', () => {
    expect(toKakaoLoginPath('https://evil.com')).toBe('/auth/kakao/login');
  });
});

describe('withoutLoginErrorPath', () => {
  it('error 만 빼고 next 는 남긴다', () => {
    expect(
      withoutLoginErrorPath(
        new URLSearchParams({
          error: 'AUTH_OAUTH_UNAVAILABLE',
          next: '/items',
        }),
      ),
    ).toBe('/login?next=%2Fitems');
  });

  it('error 밖에 없으면 로그인 화면 주소만 남긴다', () => {
    expect(
      withoutLoginErrorPath(
        new URLSearchParams({ error: 'AUTH_OAUTH_UNAVAILABLE' }),
      ),
    ).toBe('/login');
  });
});

/** 비율 스타일을 Content 프레임 1x 좌표로 되돌린다 */
function toFramePx(style: ReturnType<typeof toLoginIntroStyle>) {
  const ratio = (value: unknown) => Number.parseFloat(String(value)) / 100;
  return {
    x: ratio(style.left) * LOGIN_INTRO_SCENE.width,
    y: ratio(style.top) * LOGIN_INTRO_SCENE.height + LOGIN_INTRO_SCENE.top,
    w: ratio(style.width) * LOGIN_INTRO_SCENE.width,
    h: ratio(style.height) * LOGIN_INTRO_SCENE.height,
  };
}

describe('toLoginIntroStyle', () => {
  it('집 몸체를 Figma 몸체(227×199, 82.5,262) 자리에 그린다', () => {
    const body = toFramePx(
      toLoginIntroStyle(LOGIN_INTRO_BODY, LOGIN_INTRO_HOUSE_FIT),
    );

    expect(body.x).toBeCloseTo(82.5);
    expect(body.y).toBeCloseTo(262);
    expect(body.w).toBeCloseTo(227);
    expect(body.h).toBeCloseTo(199, 0);
  });

  it('지붕은 몸체와 같은 배율로 몸체 바로 위에 얹는다(Figma 지붕 위 끝 175.5)', () => {
    const roof = toFramePx(
      toLoginIntroStyle(LOGIN_INTRO_ROOF, LOGIN_INTRO_HOUSE_FIT),
    );

    expect(roof.y).toBeCloseTo(175.5, 0);
    expect(roof.y + roof.h).toBeCloseTo(262, 0);
  });

  it('로고는 집과 따로 0.9배로, Figma 로고 자리(가운데 197 · 위 433.5)에 그린다', () => {
    const logo = toFramePx(
      toLoginIntroStyle(LOGIN_INTRO_LOGO, LOGIN_INTRO_LOGO_FIT),
    );

    expect(logo.x + logo.w / 2).toBeCloseTo(197);
    expect(logo.y).toBeCloseTo(433.5);
    expect(logo.w).toBeCloseTo(283.7, 0);
  });

  it('시작 시간을 싣는다', () => {
    expect(
      toLoginIntroStyle(LOGIN_INTRO_LOGO, LOGIN_INTRO_LOGO_FIT).animationDelay,
    ).toBe('1.7s');
  });
});
