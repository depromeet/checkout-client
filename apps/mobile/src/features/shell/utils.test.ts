// 잡으려는 실패: 원문 · 고객센터 같은 남의 주소가 앱 웹뷰 안에서 열려 앱이 남의 사이트가 됨 ·
// 카카오 · 애플 로그인이 웹뷰 밖에서 열려 로그인 쿠키가 남지 않음 · 우리와 비슷한 도메인을 우리 웹으로 오인 ·
// iframe 임베드가 바깥으로 튕김 · 카카오톡 앱 주소(intent)를 풀지 못해 로그인이 멈춤 · 스크립트 주소 실행 ·
// 주소에 담긴 문서 · 기기 파일을 OS 에 넘김 · 앱이 없을 때 대체 주소 · 스토어로 못 가거나 엉뚱한 차례로 엶 ·
// 우리 웹이 아닌 페이지(카카오 로그인 화면 · 비슷한 도메인)가 보낸 메시지를 셸이 처리함 · 모양이 틀리거나 모르는 메시지에 셸이 깨짐 ·
// 정해진 메시지가 맞는 할 일로 가지 않음 ·
// 카카오 JS SDK 의 카카오톡 로그인(Android 액션 intent · iOS 유니버설 링크)이 카카오톡을 못 엶 ·
// 카카오톡이 없을 때 카카오 계정 화면이 웹뷰 밖에서 열려 로그인이 앱에 남지 않음(결정 기록 0024) ·
// 카카오톡 로그인 화면이 카카오톡의 원래 작업 위에 열려 승인 뒤 채팅방이 남음 · 페이지가 고른 다른 실행 방식(권한 넘기기 등)을 그대로 씀 ·
// 앱이 잠깐 뒤에 있을 때(Face ID 창 등) 온 애플 로그인 결과(폼 전송)를 붙잡았다 주소만 다시 열어 로그인이 실패함 ·
// 로그인에서 밀어서 뒤로 가기가 켜지거나, 탭 첫 화면 · 약관 동의(끄면 그 위 화면에서 밀 때 뒤가 하얗다) · 안쪽 화면에서 꺼짐 ·
// 앱 → 웹 메시지가 웹의 받는 쪽에 JSON 문자열로 닿지 않음 · 받는 쪽이 없는 페이지에서 오류가 남
// 로그인을 마친 화면을 못 알아봐 Android 뒤로 가기가 로그인 화면으로 감 · 가입 동의 · 약관을 마친 화면으로 봐 뒤로 가면 로그인 화면 대신 앱이 닫힘(#398) ·
// 로그인 직후 저절로 뜬 안내가 Android 뒤로 가기에 닫히지 않음 · 로그인 기록을 지우기 전에 누른 뒤로 가기가 로그인 화면으로 감(#532) ·
// 웹에 창 · 시트가 열려 있는데 Android 뒤로 가기가 앱을 닫거나 앞 화면으로 감(#431)
import { describe, expect, it, vi } from 'vitest';

import {
  canSwipeBack,
  handleWebMessage,
  isServiceDown,
  parseIntentUrl,
  shouldHoldNavigation,
  toAppToWebScript,
  toBackStep,
  toLoadUrlScript,
  toLoginPhase,
  toLoginStep,
  toNavigationTarget,
  toOtherAppSteps,
  toRetryUrl,
} from '@/features/shell/utils';

const WEB_ORIGIN = 'https://dev.check-out.dev';

describe('toNavigationTarget', () => {
  it('우리 웹 주소는 웹뷰에서 연다', () => {
    expect(
      toNavigationTarget(
        { url: 'https://dev.check-out.dev/collection/items/1?from=all' },
        WEB_ORIGIN,
      ),
    ).toBe('webview');
  });

  it('카카오 인가 · 계정 로그인 화면은 웹뷰에서 연다 — 로그인 쿠키가 웹뷰에 남아야 한다', () => {
    expect(
      toNavigationTarget(
        { url: 'https://kauth.kakao.com/oauth/authorize?client_id=x' },
        WEB_ORIGIN,
      ),
    ).toBe('webview');
    expect(
      toNavigationTarget(
        { url: 'https://accounts.kakao.com/login/?continue=x' },
        WEB_ORIGIN,
      ),
    ).toBe('webview');
  });

  it('애플 인가 화면은 웹뷰에서 연다 — 다른 애플 주소는 인앱 브라우저로', () => {
    expect(
      toNavigationTarget(
        { url: 'https://appleid.apple.com/auth/authorize?client_id=x' },
        WEB_ORIGIN,
      ),
    ).toBe('webview');
    expect(
      toNavigationTarget({ url: 'https://www.apple.com/' }, WEB_ORIGIN),
    ).toBe('browser');
  });

  it('남의 웹 주소(원문 · 고객센터 폼)는 인앱 브라우저로 연다', () => {
    expect(
      toNavigationTarget(
        { url: 'https://www.instagram.com/p/abc/' },
        WEB_ORIGIN,
      ),
    ).toBe('browser');
    expect(
      toNavigationTarget({ url: 'http://example.com/post' }, WEB_ORIGIN),
    ).toBe('browser');
  });

  it('출처가 다르면 우리 웹이 아니다 — 운영 주소 · 다른 포트 · 하위 도메인', () => {
    expect(
      toNavigationTarget({ url: 'https://check-out.dev/chat' }, WEB_ORIGIN),
    ).toBe('browser');
    expect(
      toNavigationTarget(
        { url: 'https://dev.check-out.dev.evil.com/chat' },
        WEB_ORIGIN,
      ),
    ).toBe('browser');
  });

  it('iframe 안의 이동은 그대로 둔다', () => {
    expect(
      toNavigationTarget(
        { url: 'https://www.instagram.com/p/abc/embed', isTopFrame: false },
        WEB_ORIGIN,
      ),
    ).toBe('webview');
  });

  it('맨 위 문서인지 모르면(Android) 맨 위 이동으로 본다', () => {
    expect(
      toNavigationTarget(
        { url: 'https://www.instagram.com/p/abc/' },
        WEB_ORIGIN,
      ),
    ).toBe('browser');
  });

  it('다른 앱 주소는 OS 에 넘긴다', () => {
    expect(
      toNavigationTarget({ url: 'kakaotalk://kakaologin?x=1' }, WEB_ORIGIN),
    ).toBe('os');
    expect(
      toNavigationTarget(
        {
          url: 'intent://kakaologin#Intent;scheme=kakaotalk;package=com.kakao.talk;end',
        },
        WEB_ORIGIN,
      ),
    ).toBe('os');
  });

  it('카카오톡을 여는 카카오 유니버설 링크는 OS 에 넘긴다', () => {
    expect(
      toNavigationTarget(
        {
          url: 'https://talk-apps.kakao.com/scheme/kakaotalk%3A%2F%2Finappbrowser%3Furl%3Dx&web=https%3A%2F%2Fkauth.kakao.com%2Foauth%2Fauthorize',
        },
        WEB_ORIGIN,
      ),
    ).toBe('os');
  });

  it('빈 문서는 웹뷰에서 연다', () => {
    expect(toNavigationTarget({ url: 'about:blank' }, WEB_ORIGIN)).toBe(
      'webview',
    );
  });

  it('스크립트 주소는 열지 않는다', () => {
    expect(toNavigationTarget({ url: 'javascript:alert(1)' }, WEB_ORIGIN)).toBe(
      'block',
    );
  });

  it('주소에 담긴 문서 · 기기 파일은 OS 에 넘기지 않는다', () => {
    expect(
      toNavigationTarget({ url: 'data:text/html,<b>x</b>' }, WEB_ORIGIN),
    ).toBe('block');
    expect(toNavigationTarget({ url: 'file:///etc/hosts' }, WEB_ORIGIN)).toBe(
      'block',
    );
  });

  it('읽을 수 없는 주소는 열지 않는다', () => {
    expect(toNavigationTarget({ url: 'not a url' }, WEB_ORIGIN)).toBe('block');
  });
});

describe('canSwipeBack', () => {
  it.each([
    ['탭 첫 화면', '/collection', true],
    ['탭 첫 화면', '/chat', true],
    ['탭 첫 화면', '/mypage', true],
    ['쿼리가 붙은 로그인', '/login?next=%2Fchat', false],
    ['약관 동의 — 웹이 막는다', '/signup/consent', true],
    ['탭 아래 목록', '/collection/all', true],
    ['저장물 상세', '/collection/items/7?from=all', true],
    ['마이페이지 하위', '/mypage/account', true],
    ['약관', '/terms', true],
  ])('%s %s → %s', (_, path, expected) => {
    expect(canSwipeBack(`${WEB_ORIGIN}${path}`, WEB_ORIGIN)).toBe(expected);
  });

  it('카카오 로그인 화면에서는 켠다 — 경로가 같아도 우리 웹이 아니다', () => {
    expect(canSwipeBack('https://accounts.kakao.com/login', WEB_ORIGIN)).toBe(
      true,
    );
  });

  it('읽을 수 없는 주소면 끈다', () => {
    expect(canSwipeBack('', WEB_ORIGIN)).toBe(false);
  });
});

describe('toOtherAppSteps', () => {
  it('intent 가 아닌 다른 앱 주소는 OS 에 그대로 넘긴다', () => {
    expect(toOtherAppSteps('kakaotalk://kakaologin?x=1')).toEqual([
      { via: 'os', url: 'kakaotalk://kakaologin?x=1' },
    ]);
  });

  it('intent 는 앱 주소 → 대체 웹 주소 차례이고, 대체 주소가 있으면 스토어로 가지 않는다', () => {
    expect(
      toOtherAppSteps(
        'intent://open#Intent;scheme=other;package=com.other;S.browser_fallback_url=https%3A%2F%2Fother.example%2Fopen;end',
      ),
    ).toEqual([
      { via: 'os', url: 'other://open' },
      { via: 'browser', url: 'https://other.example/open' },
    ]);
  });

  it('대체 주소가 카카오 로그인 화면이면 웹뷰 안에서 연다', () => {
    expect(
      toOtherAppSteps(
        'intent://kakaologin#Intent;scheme=kakaotalk;package=com.kakao.talk;S.browser_fallback_url=https%3A%2F%2Faccounts.kakao.com%2Flogin;end',
      ),
    ).toEqual([
      { via: 'os', url: 'kakaotalk://kakaologin' },
      { via: 'webview', url: 'https://accounts.kakao.com/login' },
    ]);
  });

  it('카카오 JS SDK 의 액션 intent 는 값을 풀어 보내고, 카카오톡이 없으면 카카오 계정 화면을 웹뷰 안에서 연다', () => {
    expect(
      toOtherAppSteps(
        'intent:#Intent;action=com.kakao.talk.intent.action.CAPRI_LOGGED_IN_ACTIVITY;launchFlags=0x08880000;S.com.kakao.sdk.talk.appKey=abc;S.com.kakao.sdk.talk.extraparams=%7B%22a%22%3A1%7D;S.browser_fallback_url=https%3A%2F%2Fkauth.kakao.com%2Foauth%2Fauthorize%3Fx%3D1;end;',
      ),
    ).toEqual([
      {
        via: 'intent',
        action: 'com.kakao.talk.intent.action.CAPRI_LOGGED_IN_ACTIVITY',
        extras: [
          { key: 'com.kakao.sdk.talk.appKey', value: 'abc' },
          { key: 'com.kakao.sdk.talk.extraparams', value: '{"a":1}' },
        ],
        launchFlags: 0x08880000,
      },
      { via: 'webview', url: 'https://kauth.kakao.com/oauth/authorize?x=1' },
    ]);
  });

  it('카카오톡 로그인이 아닌 액션 intent 는 보내지 않는다', () => {
    expect(
      toOtherAppSteps(
        'intent:#Intent;action=android.intent.action.CALL;S.x=1;S.browser_fallback_url=https%3A%2F%2Fother.example%2F;end;',
      ),
    ).toEqual([{ via: 'browser', url: 'https://other.example/' }]);
  });

  it('카카오톡 유니버설 링크는 카카오톡이 있을 때만 OS 에 넘기고, 없으면 대체 주소를 웹뷰 안에서 연다', () => {
    const link =
      'https://talk-apps.kakao.com/scheme/kakaotalk%3A%2F%2Finappbrowser%3Furl%3Dx&web=https%3A%2F%2Fkauth.kakao.com%2Foauth%2Fauthorize%3Fx%3D1';
    expect(toOtherAppSteps(link)).toEqual([
      { via: 'installed', url: link, appScheme: 'kakaotalk://' },
      { via: 'webview', url: 'https://kauth.kakao.com/oauth/authorize?x=1' },
    ]);
  });

  it('카카오톡 유니버설 링크의 대체 주소가 웹 주소가 아니면 버린다', () => {
    const link =
      'https://talk-apps.kakao.com/scheme/kakaotalk%3A%2F%2Fx&web=javascript%3Aalert(1)';
    expect(toOtherAppSteps(link)).toEqual([
      { via: 'installed', url: link, appScheme: 'kakaotalk://' },
    ]);
  });

  it('intent 안에 숨긴 막힌 스킴(스크립트 · 문서 · 기기 파일)은 OS 에 넘기지 않는다', () => {
    expect(
      toOtherAppSteps('intent://etc/hosts#Intent;scheme=file;end'),
    ).toEqual([]);
    expect(toOtherAppSteps('intent://x#Intent;scheme=javascript;end')).toEqual(
      [],
    );
    expect(toOtherAppSteps('intent://x#Intent;scheme=data;end')).toEqual([]);
  });

  it('대체 주소가 없으면 앱 주소 → 스토어 차례다', () => {
    expect(
      toOtherAppSteps(
        'intent://kakaologin#Intent;scheme=kakaotalk;package=com.kakao.talk;end',
      ),
    ).toEqual([
      { via: 'os', url: 'kakaotalk://kakaologin' },
      { via: 'os', url: 'market://details?id=com.kakao.talk' },
    ]);
  });
});

describe('parseIntentUrl', () => {
  it('스킴 · 패키지 · 대체 주소를 푼다', () => {
    expect(
      parseIntentUrl(
        'intent://kakaologin?x=1#Intent;scheme=kakaotalk;package=com.kakao.talk;S.browser_fallback_url=https%3A%2F%2Faccounts.kakao.com%2Flogin;end',
      ),
    ).toEqual({
      appUrl: 'kakaotalk://kakaologin?x=1',
      fallbackUrl: 'https://accounts.kakao.com/login',
      packageName: 'com.kakao.talk',
      action: null,
      extras: [],
      launchFlags: 0,
    });
  });

  it('없는 값은 null 이다', () => {
    expect(parseIntentUrl('intent://x#Intent;end')).toEqual({
      appUrl: null,
      fallbackUrl: null,
      packageName: null,
      action: null,
      extras: [],
      launchFlags: 0,
    });
  });

  it('실행 방식은 카카오톡 로그인 화면을 따로 여는 값만 남긴다 — 그 밖의 값 · 숫자가 아닌 값은 버린다', () => {
    expect(
      parseIntentUrl('intent:#Intent;action=a;launchFlags=0x08880000;end')
        .launchFlags,
    ).toBe(0x08880000);
    // 0x00000001 은 주소 읽기 권한을 넘기는 값(FLAG_GRANT_READ_URI_PERMISSION)
    expect(
      parseIntentUrl('intent:#Intent;action=a;launchFlags=0x08880001;end')
        .launchFlags,
    ).toBe(0x08880000);
    expect(
      parseIntentUrl('intent:#Intent;action=a;launchFlags=abc;end').launchFlags,
    ).toBe(0);
  });

  it('웹 주소가 아닌 대체 주소는 버린다', () => {
    expect(
      parseIntentUrl(
        'intent://x#Intent;scheme=a;S.browser_fallback_url=javascript%3Aalert(1);end',
      ).fallbackUrl,
    ).toBeNull();
  });

  it('intent 주소가 아니면 모두 null 이다', () => {
    expect(parseIntentUrl('kakaotalk://x')).toEqual({
      appUrl: null,
      fallbackUrl: null,
      packageName: null,
      action: null,
      extras: [],
      launchFlags: 0,
    });
  });
});

describe('handleWebMessage', () => {
  function createHandlers() {
    return {
      LOGOUT: vi.fn(),
      WITHDRAW: vi.fn(),
      MODAL_OPENED: vi.fn(),
      MODAL_CLOSED: vi.fn(),
      READ_SHARED_FILE: vi.fn(),
      DELETE_SHARED_FILE: vi.fn(),
    };
  }

  it('우리 웹이 보낸 메시지를 맞는 할 일로 보낸다', () => {
    const handlers = createHandlers();
    handleWebMessage(
      { url: `${WEB_ORIGIN}/mypage`, data: '{"type":"LOGOUT"}' },
      WEB_ORIGIN,
      handlers,
    );
    expect(handlers.LOGOUT).toHaveBeenCalledOnce();
    expect(handlers.WITHDRAW).not.toHaveBeenCalled();
  });

  it('다른 출처가 보낸 메시지는 무시한다 — 카카오 로그인 화면 · 비슷한 도메인', () => {
    const handlers = createHandlers();
    handleWebMessage(
      { url: 'https://accounts.kakao.com/login', data: '{"type":"LOGOUT"}' },
      WEB_ORIGIN,
      handlers,
    );
    handleWebMessage(
      {
        url: 'https://dev.check-out.dev.evil.test/',
        data: '{"type":"LOGOUT"}',
      },
      WEB_ORIGIN,
      handlers,
    );
    expect(handlers.LOGOUT).not.toHaveBeenCalled();
  });

  it('모르는 메시지 · JSON 이 아닌 문자열은 무시한다', () => {
    const handlers = createHandlers();
    handleWebMessage(
      { url: WEB_ORIGIN, data: '{"type":"OPEN_CAMERA"}' },
      WEB_ORIGIN,
      handlers,
    );
    handleWebMessage({ url: WEB_ORIGIN, data: 'hello' }, WEB_ORIGIN, handlers);
    expect(handlers.LOGOUT).not.toHaveBeenCalled();
    expect(handlers.WITHDRAW).not.toHaveBeenCalled();
  });
});

describe('toAppToWebScript', () => {
  // 셸이 웹뷰에 넣는 스크립트를 웹 페이지처럼 돌려 본다 — window 자리에 받는 쪽만 둔다
  function runInPage(script: string, window: object) {
    new Function('window', script)(window);
  }

  it('웹의 받는 쪽에 메시지를 JSON 문자열로 넘긴다', () => {
    const receive = vi.fn();
    runInPage(toAppToWebScript({ type: 'APP_ACTIVE' }), {
      CheckOutBridge: { receive },
    });
    expect(receive).toHaveBeenCalledWith('{"type":"APP_ACTIVE"}');
  });

  it('받는 쪽이 없는 페이지에서는 아무 일도 없다', () => {
    expect(() =>
      runInPage(toAppToWebScript({ type: 'APP_ACTIVE' }), {}),
    ).not.toThrow();
  });
});

describe('shouldHoldNavigation', () => {
  const background = {
    platform: 'ios',
    appState: 'background',
    target: 'webview',
    isTopFrame: true,
  } as const;

  it('iOS 에서 앱이 뒤에 있는 동안 우리 웹 문서로 넘어가려 하면 붙잡는다', () => {
    expect(shouldHoldNavigation(background)).toBe(true);
    expect(shouldHoldNavigation({ ...background, appState: 'inactive' })).toBe(
      true,
    );
  });

  it('앱이 앞에 있거나 아직 상태를 모르면(첫 실행) 붙잡지 않는다', () => {
    expect(shouldHoldNavigation({ ...background, appState: 'active' })).toBe(
      false,
    );
    expect(shouldHoldNavigation({ ...background, appState: 'unknown' })).toBe(
      false,
    );
    expect(shouldHoldNavigation({ ...background, appState: null })).toBe(false);
  });

  it('폼 전송은 붙잡지 않는다 — 주소만 다시 열면 애플이 보낸 로그인 결과가 사라진다', () => {
    expect(
      shouldHoldNavigation({
        ...background,
        appState: 'inactive',
        navigationType: 'formsubmit',
      }),
    ).toBe(false);
  });

  it('Android · iframe 안 이동 · 웹뷰 밖 주소는 붙잡지 않는다', () => {
    expect(shouldHoldNavigation({ ...background, platform: 'android' })).toBe(
      false,
    );
    expect(shouldHoldNavigation({ ...background, isTopFrame: false })).toBe(
      false,
    );
    expect(shouldHoldNavigation({ ...background, target: 'os' })).toBe(false);
  });
});

describe('toLoadUrlScript', () => {
  it('주소를 문자열 그대로 넘겨 웹뷰 문서를 옮긴다 — 따옴표가 든 주소도 스크립트를 깨지 않는다', () => {
    const assign = vi.fn();
    const url =
      "https://dev.check-out.dev/auth/kakao/callback?code=a'b&state=c";
    new Function('window', toLoadUrlScript(url))({ location: { assign } });
    expect(assign).toHaveBeenCalledWith(url);
  });
});

describe('toLoginStep', () => {
  it.each([
    ['로그인', '/login', 'login'],
    ['쿼리가 붙은 로그인', '/login?next=%2Fcollection', 'login'],
    ['챗봇', '/chat', 'member'],
    ['저장물 상세', '/collection/items/7?from=all', 'member'],
    ['내보내기 가이드', '/bulk-import/kakaotalk/guide', 'member'],
    ['마이페이지 하위', '/mypage/account', 'member'],
    ['가입 동의', '/signup/consent', null],
    ['가입 동의에서 여는 약관', '/terms', null],
    ['인증 라우트', '/auth/kakao/callback?code=x', null],
    ['이름만 비슷한 경로', '/chatting', null],
  ])('%s %s → %s', (_, path, expected) => {
    expect(toLoginStep(`${WEB_ORIGIN}${path}`, WEB_ORIGIN)).toBe(expected);
  });

  it('카카오 로그인 화면은 경로가 같아도 우리 로그인 화면이 아니다', () => {
    expect(
      toLoginStep('https://accounts.kakao.com/login', WEB_ORIGIN),
    ).toBeNull();
  });
});

describe('toBackStep', () => {
  it('창 · 시트가 열려 있으면 돌아갈 기록이 있든 없든 그것만 닫는다', () => {
    expect(
      toBackStep({
        isLoadFailed: false,
        isModalOpen: true,
        canGoBack: false,
        hasLoginHistory: false,
      }),
    ).toBe('close-modal');
    expect(
      toBackStep({
        isLoadFailed: false,
        isModalOpen: true,
        canGoBack: true,
        hasLoginHistory: false,
      }),
    ).toBe('close-modal');
  });

  it('열린 것이 없으면 앞 화면으로 가고, 첫 화면이면 OS 에 맡긴다', () => {
    expect(
      toBackStep({
        isLoadFailed: false,
        isModalOpen: false,
        canGoBack: true,
        hasLoginHistory: false,
      }),
    ).toBe('go-back');
    expect(
      toBackStep({
        isLoadFailed: false,
        isModalOpen: false,
        canGoBack: false,
        hasLoginHistory: false,
      }),
    ).toBe('leave-app');
  });

  it('불러오기 실패 화면이 떠 있으면 가려진 웹뷰를 움직이지 않고 OS 에 맡긴다', () => {
    expect(
      toBackStep({
        isLoadFailed: true,
        isModalOpen: true,
        canGoBack: true,
        hasLoginHistory: false,
      }),
    ).toBe('leave-app');
  });
});

describe('toBackStep — 로그인 기록이 남은 동안', () => {
  const state = { isLoadFailed: false, canGoBack: true, hasLoginHistory: true };

  it('로그인 화면으로 돌아가지 않고 OS 에 맡긴다', () => {
    expect(toBackStep({ ...state, isModalOpen: false })).toBe('leave-app');
  });

  it('저절로 뜬 안내가 열려 있으면 그것만 닫는다', () => {
    expect(toBackStep({ ...state, isModalOpen: true })).toBe('close-modal');
  });
});

describe('toLoginPhase', () => {
  it('로그인 화면을 지나 회원 화면에 닿으면 마친 것으로 본다', () => {
    expect(toLoginPhase('none', 'login')).toBe('logging-in');
    expect(toLoginPhase('logging-in', 'member')).toBe('signed-in');
  });

  it('카카오 · 애플 · 가입 동의에서는 아직 마치지 않았다', () => {
    expect(toLoginPhase('logging-in', null)).toBe('logging-in');
  });

  it('로그인 화면을 거치지 않고 연 회원 화면은 지울 기록이 없다', () => {
    expect(toLoginPhase('none', 'member')).toBe('none');
  });

  it('마친 뒤 화면을 옮겨도 지울 때까지 그대로고, 로그아웃해 로그인 화면으로 가면 처음부터 센다', () => {
    expect(toLoginPhase('signed-in', 'member')).toBe('signed-in');
    expect(toLoginPhase('signed-in', null)).toBe('signed-in');
    expect(toLoginPhase('signed-in', 'login')).toBe('logging-in');
  });
});

describe('isServiceDown', () => {
  it.each([
    [`${WEB_ORIGIN}/chat`, 500, true],
    [`${WEB_ORIGIN}/chat`, 503, true],
    [`${WEB_ORIGIN}/no-page`, 404, false],
    ['https://kauth.kakao.com/oauth/authorize', 500, false],
    ['not a url', 500, false],
  ])('%s 이 %i 로 답하면 %s', (url, statusCode, expected) => {
    expect(isServiceDown({ url, statusCode }, WEB_ORIGIN)).toBe(expected);
  });
});

describe('toRetryUrl', () => {
  const webUrl = new URL(WEB_ORIGIN);

  it('못 연 우리 화면은 주소 그대로 다시 연다', () => {
    const url = `${WEB_ORIGIN}/collection/items/41?from=duplicate`;
    expect(toRetryUrl(url, webUrl)).toBe(url);
  });

  it.each([
    `${WEB_ORIGIN}/auth/kakao/callback?code=abc&state=def`,
    'https://kauth.kakao.com/oauth/authorize?state=def',
    '',
  ])(
    '한 번 쓰고 버리는 로그인 주소 · 남의 주소 · 빈 주소(%s)면 첫 화면을 연다',
    (url) => {
      expect(toRetryUrl(url, webUrl)).toBe(webUrl.href);
    },
  );
});
