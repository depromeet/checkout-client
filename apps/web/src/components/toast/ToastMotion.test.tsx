// 잡으려는 실패: 토스트가 저절로 사라지지 않거나 퇴장 모션 전에 사라지는 것, 넘긴 시간(스낵바 · PRD 가 정한 시간)을 무시하는 것,
// 부르는 쪽이 다시 그릴 때마다 센 시간이 처음으로 돌아가 계속 떠 있는 것
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  SNACKBAR_DURATION_MS,
  ToastMotion,
} from '@/components/toast/ToastMotion';

// 시안 Toast 공통 규칙 — 토스트 1.5초 · 스낵바 3초 · 퇴장 160ms
const TOAST_MS = 1_500;
const EXIT_MS = 160;

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** 퇴장 타이머는 머무는 시간이 끝나고 다시 그린 뒤에 걸린다 — 나눠서 보낸다 */
function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

describe('ToastMotion', () => {
  it.each([
    ['시간을 비우면 1.5초', undefined, TOAST_MS],
    ['스낵바 시간을 넘기면 3초', SNACKBAR_DURATION_MS, 3_000],
  ])('%s 보이고 퇴장 모션까지 끝나면 알린다', (_, durationMs, shownMs) => {
    const onDone = vi.fn();
    render(
      <ToastMotion onDone={onDone} durationMs={durationMs}>
        알림
      </ToastMotion>,
    );

    advance(shownMs);
    advance(EXIT_MS - 1);
    expect(onDone).not.toHaveBeenCalled();

    advance(1);
    expect(onDone).toHaveBeenCalledOnce();
  });

  it('떠 있는 동안 다시 그려도 센 시간을 이어 간다', () => {
    const onDone = vi.fn();
    const { rerender } = render(<ToastMotion onDone={vi.fn()} />);

    advance(TOAST_MS - 1);
    rerender(<ToastMotion onDone={onDone} />);
    advance(1);
    advance(EXIT_MS);

    expect(onDone).toHaveBeenCalledOnce();
  });
});
