// 잡으려는 실패: 앱 셸이 받을 수 없는 모양으로 보냄 · 브라우저(앱 웹뷰가 아님)에서 보내다가 오류로 로그아웃 흐름이 멈춤 ·
// 셸이 보낸 메시지가 화면에 안 닿음 · 모양이 틀린 메시지를 화면에 넘김 · 그만 들은 뒤에도 받음
import { afterEach, describe, expect, it, vi } from 'vitest';

import { sendToApp, subscribeAppMessages } from '@/lib/app-bridge';

afterEach(() => {
  Reflect.deleteProperty(window, 'ReactNativeWebView');
  Reflect.deleteProperty(window, 'CheckOutBridge');
});

/** 셸이 웹뷰에서 부르는 것처럼 받는 쪽을 부른다 */
function receiveFromApp(data: unknown) {
  const receiver: unknown = Reflect.get(window, 'CheckOutBridge');
  if (typeof receiver !== 'object' || receiver === null)
    throw new Error('받는 쪽이 없다');
  Reflect.apply(Reflect.get(receiver, 'receive'), receiver, [data]);
}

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

describe('subscribeAppMessages', () => {
  it('셸이 보낸 메시지를 듣는 곳에 넘기고, 그만 들으면 넘기지 않는다', () => {
    const onMessage = vi.fn();
    const unsubscribe = subscribeAppMessages(onMessage);

    receiveFromApp('{"type":"APP_ACTIVE"}');
    expect(onMessage).toHaveBeenCalledWith({ type: 'APP_ACTIVE' });

    unsubscribe();
    receiveFromApp('{"type":"APP_ACTIVE"}');
    expect(onMessage).toHaveBeenCalledTimes(1);
  });

  it('모양이 틀리거나 모르는 메시지는 넘기지 않는다', () => {
    const onMessage = vi.fn();
    subscribeAppMessages(onMessage);

    receiveFromApp('not json');
    receiveFromApp('{"type":"UNKNOWN"}');
    receiveFromApp({ type: 'APP_ACTIVE' });

    expect(onMessage).not.toHaveBeenCalled();
  });
});
