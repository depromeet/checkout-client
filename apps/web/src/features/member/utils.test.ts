// 잡으려는 실패: 가입일 · 동의한 날이 기기 시간대에 따라 하루 앞뒤로 갈림, 시안 날짜 모양(2026.12.12)이 아님,
// 입구가 다시 받는 중인 옛 캐시 값으로 다른 화면에 보냄(가입 동의 저장 직후 되돌려 보내기 등)
import { describe, expect, it } from 'vitest';

import { formatDate, toGateAction } from '@/features/member/utils';

describe('formatDate', () => {
  it('서버 시각을 한국 날짜 2026.12.12 모양으로 바꾼다', () => {
    expect(formatDate('2026-12-12T03:00:00Z')).toBe('2026.12.12');
  });

  it('UTC 로는 전날이어도 한국 시간으로 날짜를 자른다', () => {
    // 한국 시간 2026-12-12 00:30
    expect(formatDate('2026-12-11T15:30:00Z')).toBe('2026.12.12');
  });
});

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
