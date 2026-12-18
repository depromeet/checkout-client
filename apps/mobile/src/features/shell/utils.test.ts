// 잡으려는 실패: 원문 · 고객센터 같은 남의 주소가 앱 웹뷰 안에서 열려 앱이 남의 사이트가 됨 ·
// 카카오 로그인이 웹뷰 밖에서 열려 로그인 쿠키가 남지 않음 · 우리와 비슷한 도메인을 우리 웹으로 오인 ·
// iframe 임베드가 바깥으로 튕김 · 카카오톡 앱 주소(intent)를 풀지 못해 로그인이 멈춤 · 스크립트 주소 실행 ·
// 주소에 담긴 문서 · 기기 파일을 OS 에 넘김 · 앱이 없을 때 대체 주소 · 스토어로 못 가거나 엉뚱한 차례로 엶 ·
// 우리 웹이 아닌 페이지(카카오 로그인 화면 · 비슷한 도메인)가 보낸 메시지를 셸이 처리함 · 모양이 틀리거나 모르는 메시지에 셸이 깨짐 ·
// 정해진 메시지가 맞는 할 일로 가지 않음
import { describe, expect, it, vi } from 'vitest';

import {
  handleWebMessage,
  parseIntentUrl,
  toNavigationTarget,
  toOtherAppSteps,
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

describe('toOtherAppSteps', () => {
  it('intent 가 아닌 다른 앱 주소는 OS 에 그대로 넘긴다', () => {
    expect(toOtherAppSteps('kakaotalk://kakaologin?x=1')).toEqual([
      { via: 'os', url: 'kakaotalk://kakaologin?x=1' },
    ]);
  });

  it('intent 는 앱 주소 → 대체 웹 주소(인앱 브라우저) 차례이고, 대체 주소가 있으면 스토어로 가지 않는다', () => {
    expect(
      toOtherAppSteps(
        'intent://kakaologin#Intent;scheme=kakaotalk;package=com.kakao.talk;S.browser_fallback_url=https%3A%2F%2Faccounts.kakao.com%2Flogin;end',
      ),
    ).toEqual([
      { via: 'os', url: 'kakaotalk://kakaologin' },
      { via: 'browser', url: 'https://accounts.kakao.com/login' },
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
    });
  });

  it('없는 값은 null 이다', () => {
    expect(parseIntentUrl('intent://x#Intent;end')).toEqual({
      appUrl: null,
      fallbackUrl: null,
      packageName: null,
    });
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
    });
  });
});

describe('handleWebMessage', () => {
  function createHandlers() {
    return { LOGOUT: vi.fn(), WITHDRAW: vi.fn() };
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
