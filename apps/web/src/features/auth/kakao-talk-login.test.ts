// 잡으려는 실패: 카카오톡에서 승인해도 코드를 받은 순간을 못 알아챔 — SDK 가 돌려주는 약속이 브라우저 Promise 가 아니라
// SDK 에 묶인 es6-promise 라 `instanceof Promise` 로 가리면 늘 놓친다(2.7.6). 그러면 돌아온 뒤 3초가 지나 로딩이 로그인 화면으로 되돌아간다
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startKakaoTalkLogin } from '@/features/auth/kakao-talk-login';

const fetchMock = vi.fn<typeof fetch>();

/** SDK 의 약속처럼 `then` 만 있는 값 — 브라우저 Promise 가 아니다. 코드를 받은 순간을 시험이 정한다 */
function sdkPromise() {
  let receiveCode = () => {};
  const promise = {
    then(onFulfilled: () => void) {
      receiveCode = onFulfilled;
    },
  };
  return { promise, receiveCode: () => receiveCode() };
}

/** 카카오 CDN 스크립트 대신 미리 넣어 둔 SDK — 이미 있으면 스크립트를 불러오지 않는다 */
function useKakaoSdk(authorizeResult: unknown) {
  window.Kakao = {
    init: vi.fn(),
    isInitialized: () => true,
    Auth: { authorize: vi.fn(() => authorizeResult) },
  };
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockResolvedValue(
    Response.json({
      data: {
        javascriptKey: 'javascript-key',
        redirectUri: 'http://localhost:3000/auth/kakao/callback',
        state: 'state',
      },
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  delete window.Kakao;
});

describe('startKakaoTalkLogin', () => {
  it('SDK 의 약속이 브라우저 Promise 가 아니어도 코드를 받은 순간 알린다', async () => {
    const { promise, receiveCode } = sdkPromise();
    useKakaoSdk(promise);
    const onAuthorized = vi.fn();

    await startKakaoTalkLogin('/chat', onAuthorized);
    expect(onAuthorized).not.toHaveBeenCalled();

    receiveCode();
    await vi.waitFor(() => expect(onAuthorized).toHaveBeenCalledOnce());
  });

  it('SDK 가 약속을 돌려주지 않으면(카카오 계정 화면으로 감) 알리지 않는다', async () => {
    useKakaoSdk(undefined);
    const onAuthorized = vi.fn();

    await startKakaoTalkLogin('/chat', onAuthorized);

    await Promise.resolve();
    expect(onAuthorized).not.toHaveBeenCalled();
  });
});
