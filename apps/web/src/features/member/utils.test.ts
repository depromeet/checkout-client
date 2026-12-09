// 잡으려는 실패: 입구가 다시 받는 중인 옛 캐시 값으로 다른 화면에 보냄(가입 동의 저장 직후 되돌려 보내기 등)
import { describe, expect, it } from 'vitest';

import { toGateAction } from '@/features/member/utils';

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
