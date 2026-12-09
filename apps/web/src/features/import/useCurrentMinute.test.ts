// 잡으려는 실패: 화면을 연 시각 기준으로 갱신해 분이 바뀐 뒤에도 지금 시각이 늦게 바뀌는 것,
// 한 번 갱신한 뒤 다음 분부터는 멈추는 것
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useCurrentMinute } from '@/features/import/useCurrentMinute';

describe('useCurrentMinute', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('분 경계를 넘는 순간 바뀌고, 그다음 분에도 계속 바뀐다', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 59));
    const { result } = renderHook(() => useCurrentMinute());
    expect(result.current).toBe(new Date(2026, 11, 9, 10, 0).getTime());

    act(() => vi.advanceTimersByTime(1_000));
    expect(result.current).toBe(new Date(2026, 11, 9, 10, 1).getTime());

    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe(new Date(2026, 11, 9, 10, 2).getTime());
  });
});
