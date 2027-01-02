// 잡으려는 실패: 하단 탭이 있는 화면에서 왼쪽 끝을 밀어 다른 탭으로 가는 것, 안쪽 누르기 · 하단 탭이 없는 화면 · 브라우저 · Android 앱의 터치까지 막는 것, 왼쪽 끝에 걸친 버튼이 안 눌리는 것,
// 머리의 버튼만 남기는 화면에서 본문 버튼 위로 시작한 밀기가 새는 것
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 13)';

function stubUserAgent(userAgent: string) {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);
}

/** `target` 의 `x` 자리에 손가락을 댄다. 화면이 그 터치를 막았는지 돌려준다 */
function touchAt(x: number, target: Element = document.body) {
  const event = new Event('touchstart', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'touches', { value: [{ clientX: x }] });
  target.dispatchEvent(event);
  return event.defaultPrevented;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('useBlockEdgeSwipe', () => {
  it('iOS 앱에서 막는 화면이면 왼쪽 끝만 막는다', () => {
    stubUserAgent(`${IPHONE} ${toAppUserAgent('1.1.0')}`);
    renderHook(() => useBlockEdgeSwipe(true));

    expect(touchAt(0)).toBe(true);
    // iOS 가 뒤로 가기로 받은 자리(실측)
    expect(touchAt(24)).toBe(true);
    expect(touchAt(28)).toBe(false);
  });

  it('버튼을 남기는 화면이면 버튼 위의 터치만 막지 않는다', () => {
    stubUserAgent(`${IPHONE} ${toAppUserAgent('1.1.0')}`);
    const button = document.createElement('button');
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    button.append(icon);
    document.body.append(button);
    renderHook(() => useBlockEdgeSwipe(true, { keepsControlTap: true }));

    expect(touchAt(10, icon)).toBe(false);
    expect(touchAt(10)).toBe(true);
    button.remove();
  });

  it('머리의 버튼만 남기는 화면이면 본문 버튼 위의 터치는 막는다', () => {
    stubUserAgent(`${IPHONE} ${toAppUserAgent('1.1.0')}`);
    const header = document.createElement('header');
    const headerButton = document.createElement('button');
    const bodyButton = document.createElement('button');
    header.append(headerButton);
    document.body.append(header, bodyButton);
    renderHook(() => useBlockEdgeSwipe(true, { keepsHeaderTap: true }));

    expect(touchAt(10, headerButton)).toBe(false);
    expect(touchAt(24, bodyButton)).toBe(true);
    header.remove();
    bodyButton.remove();
  });

  it('막지 않는 화면으로 옮기면 풀린다', () => {
    stubUserAgent(`${IPHONE} ${toAppUserAgent('1.1.0')}`);
    const { rerender } = renderHook(
      ({ isBlocked }) => useBlockEdgeSwipe(isBlocked),
      { initialProps: { isBlocked: true } },
    );
    rerender({ isBlocked: false });

    expect(touchAt(0)).toBe(false);
  });

  it.each([
    ['iPhone 브라우저', IPHONE],
    ['Android 앱', `${ANDROID} ${toAppUserAgent('1.1.0')}`],
  ])('%s 에서는 막지 않는다', (_, userAgent) => {
    stubUserAgent(userAgent);
    renderHook(() => useBlockEdgeSwipe(true));

    expect(touchAt(0)).toBe(false);
  });
});
