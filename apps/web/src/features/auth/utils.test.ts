// 잡으려는 실패: 카카오 로그인을 마친 뒤 원래 보던 곳으로 못 돌아옴, 다른 사이트 주소를 next 로 실어 보냄,
// 로그인 실패 안내 뒤 주소에서 error 를 지우며 next 까지 지움 · 빈 ? 를 남김,
// 진입 모션 부품이 Figma 정지 화면 자리에서 벗어남(장면 위쪽을 빼지 않음 · 폭과 높이 기준을 바꿔 씀 ·
// 집과 로고를 한 배율로 줄여 집이 시안보다 큼),
// 옛 앱(셸이 카카오톡 주소를 못 넘김) · 브라우저에서 카카오톡 로그인(JS SDK)을 켜 로그인이 앱에 남지 않음,
// 카카오톡에서 돌아와도 로그인 화면이 남음 · 승인 없이 돌아왔는데 로딩이 계속 남음 · 시작 전 화면 전환에 로딩이 뜸,
// 애플이 준 이름을 성 · 이름 순서를 틀리게 합침 · 모양이 다른 user 칸에 콜백이 죽음,
// 애플 화면을 앱 밖에서 여는 옛 앱에 애플 버튼을 보임 · 브라우저에서 애플 버튼을 숨김
import { describe, expect, it } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import {
  LOGIN_INTRO_BODY,
  LOGIN_INTRO_HOUSE_FIT,
  LOGIN_INTRO_LOGO,
  LOGIN_INTRO_LOGO_FIT,
  LOGIN_INTRO_ROOF,
  LOGIN_INTRO_SCENE,
} from '@/features/auth/login-intro';
import {
  canUseAppleLogin,
  canUseKakaoTalkLogin,
  isKakaoTalkLoginLoading,
  isKakaoTalkLoginOpening,
  type KakaoTalkLoginEvent,
  type KakaoTalkLoginPhase,
  nextKakaoTalkLoginPhase,
  toAppleUserName,
  toKakaoLoginPath,
  toKakaoSdkLoginPath,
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

describe('toAppleUserName', () => {
  it('한글 이름은 성 + 이름을 붙여 쓴다', () => {
    expect(
      toAppleUserName(
        JSON.stringify({ name: { firstName: '나현', lastName: '김' } }),
      ),
    ).toBe('김나현');
  });

  it('서버가 받는 100자를 넘으면 자른다 — 이모지가 반으로 잘리지 않는다', () => {
    const nameOf = (firstName: string) =>
      toAppleUserName(JSON.stringify({ name: { firstName } }));

    expect(nameOf('a'.repeat(101))).toBe('a'.repeat(100));
    // 반쪽 글자가 남으면 쿠키에 담을 때(encodeURIComponent) 던진다
    expect(nameOf(`${'a'.repeat(99)}😀`)).toBe('a'.repeat(99));
  });

  it('한글이 아니면 이름 · 성 순서로 띄어 쓴다', () => {
    expect(
      toAppleUserName(
        JSON.stringify({ name: { firstName: 'Jane', lastName: 'Doe' } }),
      ),
    ).toBe('Jane Doe');
  });

  it('한쪽만 있으면 있는 쪽만 쓴다', () => {
    expect(
      toAppleUserName(JSON.stringify({ name: { firstName: 'Jane' } })),
    ).toBe('Jane');
  });

  it.each([
    ['칸이 없음(두 번째 로그인부터)', null],
    ['JSON 이 아님', 'not-json'],
    ['이름 칸이 없음', JSON.stringify({ email: 'x@example.com' })],
    [
      '이름이 비었음',
      JSON.stringify({ name: { firstName: ' ', lastName: '' } }),
    ],
  ])('%s 이면 null', (_, user) => {
    expect(toAppleUserName(user)).toBeNull();
  });
});

describe('toKakaoSdkLoginPath', () => {
  it('로그인 뒤 갈 곳을 싣고, 다른 사이트 주소는 싣지 않는다', () => {
    expect(toKakaoSdkLoginPath('/items')).toBe(
      '/auth/kakao/sdk-login?next=%2Fitems',
    );
    expect(toKakaoSdkLoginPath('https://evil.com')).toBe(
      '/auth/kakao/sdk-login',
    );
  });
});

describe('canUseAppleLogin', () => {
  const IOS =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';

  it('브라우저와 애플 화면을 앱 안에서 여는 셸(1.1.0 부터)에서 쓴다', () => {
    expect(canUseAppleLogin(IOS, true)).toBe(true);
    expect(canUseAppleLogin(`${IOS} ${toAppUserAgent('1.1.0')}`, true)).toBe(
      true,
    );
  });

  it('웹에 열기 전에는 새 앱에서만 쓴다', () => {
    expect(canUseAppleLogin(IOS, false)).toBe(false);
    expect(canUseAppleLogin(`${IOS} ${toAppUserAgent('1.1.0')}`, false)).toBe(
      true,
    );
  });

  it('옛 앱에서는 쓰지 않는다', () => {
    expect(canUseAppleLogin(`${IOS} ${toAppUserAgent('1.0.0')}`, true)).toBe(
      false,
    );
  });
});

describe('canUseKakaoTalkLogin', () => {
  const ANDROID_WEBVIEW =
    'Mozilla/5.0 (Linux; Android 13; SM-G781N Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/154.0.8037.106 Mobile Safari/537.36';

  it('카카오톡 주소를 넘기는 셸(1.1.0 부터)이면 쓴다', () => {
    expect(
      canUseKakaoTalkLogin(`${ANDROID_WEBVIEW} ${toAppUserAgent('1.1.0')}`),
    ).toBe(true);
  });

  it('옛 앱 · 브라우저에서는 쓰지 않는다', () => {
    expect(
      canUseKakaoTalkLogin(`${ANDROID_WEBVIEW} ${toAppUserAgent('1.0.0')}`),
    ).toBe(false);
    expect(canUseKakaoTalkLogin(ANDROID_WEBVIEW)).toBe(false);
  });
});

describe('nextKakaoTalkLoginPhase', () => {
  const run = (events: KakaoTalkLoginEvent[]) =>
    events.reduce<KakaoTalkLoginPhase>(nextKakaoTalkLoginPhase, 'idle');

  it('시작한 뒤 앱이 다시 앞으로 오면 로딩이다', () => {
    expect(isKakaoTalkLoginLoading(run(['press', 'start', 'appActive']))).toBe(
      true,
    );
  });

  it('누른 뒤 카카오톡이 나올 때까지 덮고, 안 나오면 걷는다', () => {
    expect(isKakaoTalkLoginOpening(run(['press']))).toBe(true);
    expect(isKakaoTalkLoginOpening(run(['press', 'start']))).toBe(true);
    expect(isKakaoTalkLoginOpening(run(['press', 'start', 'timeout']))).toBe(
      false,
    );
  });

  it('늦게 나온 카카오톡에 다녀와도 로딩이다', () => {
    expect(
      isKakaoTalkLoginLoading(run(['press', 'start', 'timeout', 'appActive'])),
    ).toBe(true);
  });

  it('승인하지 않고 돌아와 다시 누르면 처음처럼 시작하는 중이다', () => {
    expect(run(['press', 'start', 'appActive', 'timeout', 'press'])).toBe(
      'starting',
    );
  });

  it('시작하기 전에 앱이 앞으로 와도 로딩을 보이지 않는다', () => {
    expect(run(['appActive'])).toBe('idle');
  });

  it('돌아왔는데 코드가 안 오면 로그인 화면으로 돌아가고, 다시 다녀오면 또 로딩이다', () => {
    expect(
      isKakaoTalkLoginLoading(run(['press', 'start', 'appActive', 'timeout'])),
    ).toBe(false);
    expect(
      isKakaoTalkLoginLoading(
        run(['press', 'start', 'appActive', 'timeout', 'appActive']),
      ),
    ).toBe(true);
  });

  it('코드를 받으면 시간이 지나도 로딩이다', () => {
    expect(run(['press', 'start', 'appActive', 'authorized', 'timeout'])).toBe(
      'authorized',
    );
  });

  it('뒤로 가기 캐시로 되살아나면 처음으로 돌아간다', () => {
    expect(run(['press', 'start', 'appActive', 'authorized', 'restore'])).toBe(
      'idle',
    );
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
