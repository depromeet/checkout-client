// 잡으려는 실패: 가입일 · 동의한 날이 기기 시간대에 따라 하루 앞뒤로 갈림, 시안 날짜 모양(2026.12.12)이 아님,
// 입구가 가입 동의가 남은 회원을 들여보내거나, 동의 저장 직후 옛 캐시로 되돌려 보내거나, 401 에 실패 문구를 띄움,
// 가입 동의 화면이 동의를 마친 회원에게 양식을 다시 보여 A-4 를 또 저장함
import { describe, expect, it } from 'vitest';

import {
  formatDate,
  toMemberGateState,
  toSignupConsentGateState,
} from '@/features/member/utils';

describe('formatDate', () => {
  it('서버 시각을 한국 날짜 2026.12.12 모양으로 바꾼다', () => {
    expect(formatDate('2026-12-12T03:00:00Z')).toBe('2026.12.12');
  });

  it('UTC 로는 전날이어도 한국 시간으로 날짜를 자른다', () => {
    // 한국 시간 2026-12-12 00:30
    expect(formatDate('2026-12-11T15:30:00Z')).toBe('2026.12.12');
  });
});

describe('toMemberGateState', () => {
  const received = {
    status: 'success',
    isFetching: false,
    termsAgreementRequired: false,
    errorStatus: null,
  } as const;

  it('가입 동의를 마친 회원이면 들여보낸다', () => {
    expect(toMemberGateState(received)).toBe('ready');
  });

  it('받기 전에는 확인 중이다', () => {
    expect(
      toMemberGateState({
        ...received,
        status: 'pending',
        isFetching: true,
        termsAgreementRequired: null,
      }),
    ).toBe('checking');
  });

  it('가입 동의가 남았으면 가입 동의로 보낸다', () => {
    expect(
      toMemberGateState({ ...received, termsAgreementRequired: true }),
    ).toBe('needs-consent');
  });

  it('동의가 남은 옛 값을 다시 받는 중이면 보내지 않고 기다린다', () => {
    expect(
      toMemberGateState({
        ...received,
        isFetching: true,
        termsAgreementRequired: true,
      }),
    ).toBe('checking');
  });

  it('401 이면 로그인 화면으로 옮기는 중이다 — 실패로 보지 않는다', () => {
    expect(
      toMemberGateState({
        ...received,
        status: 'error',
        termsAgreementRequired: null,
        errorStatus: 401,
      }),
    ).toBe('leaving');
  });

  it.each([500, null])('그 밖의 실패(%s)는 실패다', (errorStatus) => {
    expect(
      toMemberGateState({
        ...received,
        status: 'error',
        termsAgreementRequired: null,
        errorStatus,
      }),
    ).toBe('failed');
  });
});

describe('toSignupConsentGateState', () => {
  const received = {
    status: 'success',
    isFetching: false,
    termsAgreementRequired: true,
    errorStatus: null,
  } as const;

  it('가입 동의가 남았으면 양식을 보인다', () => {
    expect(toSignupConsentGateState(received)).toBe('ready');
  });

  it('옛 값을 다시 받는 중이어도 동의가 남았으면 양식을 보인다 — 저장 중에 양식이 사라지지 않게', () => {
    expect(toSignupConsentGateState({ ...received, isFetching: true })).toBe(
      'ready',
    );
  });

  it('받기 전에는 확인 중이다', () => {
    expect(
      toSignupConsentGateState({
        ...received,
        status: 'pending',
        isFetching: true,
        termsAgreementRequired: null,
      }),
    ).toBe('checking');
  });

  it('가입 동의를 마친 회원이면 돌아갈 곳으로 보낸다', () => {
    expect(
      toSignupConsentGateState({ ...received, termsAgreementRequired: false }),
    ).toBe('agreed');
  });

  it('동의를 마친 옛 값을 다시 받는 중이면 보내지 않고 기다린다', () => {
    expect(
      toSignupConsentGateState({
        ...received,
        isFetching: true,
        termsAgreementRequired: false,
      }),
    ).toBe('checking');
  });

  it('401 이면 로그인 화면으로 옮기는 중이다 — 실패로 보지 않는다', () => {
    expect(
      toSignupConsentGateState({
        ...received,
        status: 'error',
        termsAgreementRequired: null,
        errorStatus: 401,
      }),
    ).toBe('leaving');
  });

  it.each([500, null])('그 밖의 실패(%s)는 실패다', (errorStatus) => {
    expect(
      toSignupConsentGateState({
        ...received,
        status: 'error',
        termsAgreementRequired: null,
        errorStatus,
      }),
    ).toBe('failed');
  });
});
