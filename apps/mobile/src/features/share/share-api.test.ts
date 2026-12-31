// 가입 미완료와 동의 철회는 같은 403이다. 내 정보 확인 실패를 철회로 단정하거나
// 동의할 때 다른 약관이나 저장 요청까지 보내지 않도록 실제 API 경계에서 확인한다.
// 열 때 세션을 맞추지 못했는데 조회까지 부르면 각자 재발급을 또 기다려 담기 화면이 그만큼 늦게 켜진다.
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  agreeToAiTransfer,
  checkOnOpen,
  resolveSaveFailure,
} from '@/features/share/share-api';
import { ApiError } from '@/lib/api/api-error';
import {
  authorizedRequest,
  prepareAppSession,
} from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

vi.mock('@/lib/app-session/app-session', () => ({
  authorizedRequest: vi.fn(),
  prepareAppSession: vi.fn(),
}));
const request = vi.mocked(authorizedRequest);
const prepare = vi.mocked(prepareAppSession);
const forbidden = ApiError.fromResponse(
  403,
  { code: 'AUTH_TERMS_AGREEMENT_REQUIRED', message: '' },
  '/items',
);
const signedOut = new AppSessionEndedError('rejected');
const agreed = { termsAgreementRequired: false, aiTransferAgreed: true };
const withdrawn = { termsAgreementRequired: false, aiTransferAgreed: false };
const signup = { termsAgreementRequired: true, aiTransferAgreed: false };

beforeEach(() => {
  request.mockReset();
  prepare.mockReset();
});

describe('열 때 확인', () => {
  const link = 'https://a.com';
  const save = { used: 3, limit: 20, resetAt: '2027-01-01T00:00:00Z' };
  const timeout = ApiError.fromNetwork(new Error('x'), '/auth/reissue', true);

  it('세션을 맞춘 뒤 한도와 내 정보를 받는다', async () => {
    request.mockResolvedValueOnce({ save }).mockResolvedValueOnce(agreed);
    expect(await checkOnOpen(link)).toEqual({
      link,
      sessionEnded: false,
      me: agreed,
      saveLimit: save,
    });
  });

  it('재발급이 시간 초과면 조회를 부르지 않고 담기 화면을 켠다', async () => {
    prepare.mockRejectedValueOnce(timeout);
    expect(await checkOnOpen(link)).toEqual({
      link,
      sessionEnded: false,
      me: null,
      saveLimit: null,
    });
    expect(request).not.toHaveBeenCalled();
  });

  it('세션이 끝났으면 로그인으로 보낸다. 조회하다 끝나도 같다', async () => {
    prepare.mockRejectedValueOnce(signedOut);
    expect(await checkOnOpen(link)).toMatchObject({ sessionEnded: true });
    request.mockRejectedValueOnce(timeout).mockRejectedValueOnce(signedOut);
    expect(await checkOnOpen(link)).toMatchObject({ sessionEnded: true });
  });

  it('조회 하나만 실패하면 받은 것은 쓴다', async () => {
    request.mockResolvedValueOnce({ save }).mockRejectedValueOnce(timeout);
    expect(await checkOnOpen(link)).toMatchObject({
      me: null,
      saveLimit: save,
    });
  });

  it('링크가 없으면 서버를 부르지 않는다', async () => {
    expect(await checkOnOpen(null)).toMatchObject({ link: null });
    expect(prepare).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('I-1 저장 실패 판정', () => {
  it.each([
    [signup, 'signupRequired'],
    [withdrawn, 'consentRequired'],
    [agreed, 'unknown'],
  ] as const)('약관 403 뒤 내 정보가 %o 이면 %s', async (me, expected) => {
    request.mockResolvedValueOnce(me);
    expect(await resolveSaveFailure(forbidden)).toBe(expected);
    expect(request).toHaveBeenCalledWith(
      'GET',
      '/members/me',
      expect.anything(),
    );
  });

  it('재조회에 실패하면 다시 담을 수 있고 세션이 끝나면 로그인으로 간다', async () => {
    request
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(signedOut);
    expect(await resolveSaveFailure(forbidden)).toBe('unknown');
    expect(await resolveSaveFailure(forbidden)).toBe('signedOut');
  });

  it('다른 403에는 재동의를 요청하지 않는다', async () => {
    const other = ApiError.fromResponse(
      403,
      { code: 'FORBIDDEN', message: '' },
      '/items',
    );
    expect(await resolveSaveFailure(other)).toBe('unknown');
    expect(request).not.toHaveBeenCalled();
  });
});

describe('A-4 외부 AI 전송 재동의', () => {
  it('AI_TRANSFER만 보여 준 글의 버전과 함께 보내고 회원 상태를 확인한다. 링크 저장은 별도다', async () => {
    request.mockResolvedValueOnce(null).mockResolvedValueOnce(agreed);
    expect(await agreeToAiTransfer()).toBe('agreed');
    expect(request).toHaveBeenNthCalledWith(
      1,
      'POST',
      '/members/me/terms-agreements',
      expect.anything(),
      { termsTypes: ['AI_TRANSFER'], versions: { AI_TRANSFER: '2' } },
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      'GET',
      '/members/me',
      expect.anything(),
    );
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('약관이 더 필요하거나 동의가 반영되지 않았으면 담기를 열지 않는다', async () => {
    request
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(signup)
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(withdrawn);
    expect(await agreeToAiTransfer()).toBe('signupRequired');
    expect(await agreeToAiTransfer()).toBe('failed');
  });

  it('재동의 후 내 정보를 확인할 수 없으면 저장을 진행하지 않는다', async () => {
    request
      .mockResolvedValueOnce(null)
      .mockRejectedValueOnce(new Error('offline'));
    expect(await agreeToAiTransfer()).toBe('failed');
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('세션 종료와 가입 필요, 일시적 오류를 구분한다', async () => {
    const missing = ApiError.fromResponse(
      400,
      { code: 'AUTH_REQUIRED_TERMS_NOT_AGREED', message: '' },
      '/members/me/terms-agreements',
    );
    request
      .mockRejectedValueOnce(signedOut)
      .mockRejectedValueOnce(missing)
      .mockRejectedValueOnce(new Error('offline'));
    expect(await agreeToAiTransfer()).toBe('signedOut');
    expect(await agreeToAiTransfer()).toBe('signupRequired');
    expect(await agreeToAiTransfer()).toBe('failed');
  });
});
