// 잡으려는 실패: 시트를 30% 넘게 끌었는데 제자리로 돌아가거나 · 조금 끌었는데 닫히는 것,
// 빠르게 쓸었는데 거리가 짧다고 돌아가는 것, 끌었다가 반대로 쓸어 되돌렸는데 닫히는 것
import { describe, expect, it } from 'vitest';

import { shouldSettleAway } from '@/components/bottom-sheet/utils';

describe('shouldSettleAway', () => {
  it('천천히 놓으면 30% 이상 끈 때만 반대 자리로 간다', () => {
    expect(shouldSettleAway({ moved: 90, range: 300, velocity: 0 })).toBe(true);
    expect(shouldSettleAway({ moved: 89, range: 300, velocity: 0 })).toBe(
      false,
    );
  });

  it('빠르게 쓸면 조금만 끌어도 반대 자리로 간다', () => {
    expect(shouldSettleAway({ moved: 10, range: 300, velocity: 0.5 })).toBe(
      true,
    );
  });

  it('많이 끌었어도 시작 자리 쪽으로 빠르게 쓸었으면 돌아간다', () => {
    expect(shouldSettleAway({ moved: 200, range: 300, velocity: -0.5 })).toBe(
      false,
    );
  });
});
