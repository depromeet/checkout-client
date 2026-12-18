// 잡으려는 실패: 앱 셸이 받을 수 없는 모양으로 보냄 · 브라우저(앱 웹뷰가 아님)에서 보내다가 오류로 로그아웃 흐름이 멈춤
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sendToApp } from '@/lib/app-bridge';

afterEach(() => {
  Reflect.deleteProperty(window, 'ReactNativeWebView');
});

describe('sendToApp', () => {
  it('앱 웹뷰면 메시지를 JSON 문자열로 보낸다', () => {
    const postMessage = vi.fn();
    Reflect.set(window, 'ReactNativeWebView', { postMessage });
    sendToApp({ type: 'LOGOUT' });
    expect(postMessage).toHaveBeenCalledWith('{"type":"LOGOUT"}');
  });

  it('브라우저면 아무것도 하지 않는다', () => {
    expect(() => sendToApp({ type: 'WITHDRAW' })).not.toThrow();
  });
});
