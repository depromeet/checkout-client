// 잡으려는 실패: 입구가 다시 받는 중인 옛 캐시 값으로 다른 화면에 보냄(가입 동의 저장 직후 되돌려 보내기 등),
// 가입 동의가 남은 회원을 철회로 보거나 철회한 회원을 놓치는 것, 동의 403 을 다른 실패로 보는 것,
// 버전이 바뀐 약관을 놓치거나, 철회한 외부 AI 전송 동의를 다시 묻는 것
import { describe, expect, it } from 'vitest';

import {
  isAiConsentWithdrawn,
  isConsentRequiredError,
  toChangedTermsTypes,
  toGateAction,
} from '@/features/member/utils';
import { ApiError } from '@/lib/api/api-error';

describe('toGateAction', () => {
  it.each([
    [false, false, 'stay'],
    [false, true, 'stay'],
    [true, false, 'leave'],
    [true, true, 'wait'],
  ] as const)(
    '보낼 쪽 %s · 다시 받는 중 %s → %s',
    (shouldLeave, isFetching, action) => {
      expect(toGateAction(shouldLeave, isFetching)).toBe(action);
    },
  );
});

describe('isAiConsentWithdrawn', () => {
  it.each([
    [false, false, true],
    [false, true, false],
    [true, false, false],
    [true, true, false],
  ] as const)(
    '가입 동의 남음 %s · 외부 AI 동의 %s → 철회 %s',
    (termsAgreementRequired, aiTransferAgreed, expected) => {
      expect(
        isAiConsentWithdrawn({ termsAgreementRequired, aiTransferAgreed }),
      ).toBe(expected);
    },
  );
});

describe('isConsentRequiredError', () => {
  const httpError = (code: string | null) =>
    new ApiError({
      kind: 'http',
      message: '요청 실패',
      url: '/api/v1/items',
      status: 403,
      code,
    });

  it('동의가 없어 막힌 403 만 고른다', () => {
    expect(
      isConsentRequiredError(httpError('AUTH_TERMS_AGREEMENT_REQUIRED')),
    ).toBe(true);
    expect(isConsentRequiredError(httpError(null))).toBe(false);
    expect(isConsentRequiredError(new Error('끊김'))).toBe(false);
  });
});

describe('toChangedTermsTypes', () => {
  const agreedAt = '2026-12-12T03:00:00Z';
  const row = (
    type: 'SERVICE' | 'PRIVACY' | 'AI_TRANSFER',
    state: 'agreed' | 'none' | 'withdrawn',
  ) => ({
    type,
    required: true,
    version: '1',
    agreed: state === 'agreed',
    agreedAt: state === 'none' ? null : agreedAt,
  });

  it.each([
    ['처음 가입', 'none', 'none', 'none', []],
    ['외부 AI 전송 동의만 바뀜', 'agreed', 'agreed', 'none', ['AI_TRANSFER']],
    ['둘이 바뀜', 'none', 'agreed', 'none', ['SERVICE', 'AI_TRANSFER']],
    [
      '철회한 회원의 이용약관이 바뀜',
      'none',
      'agreed',
      'withdrawn',
      ['SERVICE'],
    ],
    [
      '철회한 회원의 나머지 둘이 바뀜',
      'none',
      'none',
      'withdrawn',
      ['SERVICE', 'PRIVACY'],
    ],
  ] as const)('%s', (_, service, privacy, aiTransfer, expected) => {
    expect(
      toChangedTermsTypes([
        row('SERVICE', service),
        row('PRIVACY', privacy),
        row('AI_TRANSFER', aiTransfer),
      ]),
    ).toEqual(expected);
  });
});
