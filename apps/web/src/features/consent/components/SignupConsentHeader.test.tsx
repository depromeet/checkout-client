// 잡으려는 실패: iOS 앱의 약관 동의에서 왼쪽 끝을 밀어 로그인이 남은 채 나가는 것(앱은 이 화면의 밀기를 끄지 않는다), 왼쪽 위 뒤로 가기가 안 눌리는 것
import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { SignupConsentHeader } from '@/features/consent/components/SignupConsentHeader';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));

/** 왼쪽 끝에 손가락을 댄다. 화면이 그 터치를 막았는지 돌려준다 */
function touchEdge(target: Element) {
  const event = createEvent.touchStart(target, { touches: [{ clientX: 10 }] });
  fireEvent(target, event);
  return event.defaultPrevented;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SignupConsentHeader', () => {
  it('iOS 앱에서 왼쪽 끝 밀기를 막고 뒤로 가기 버튼은 남긴다', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${toAppUserAgent('1.1.0')}`,
    );
    render(<SignupConsentHeader />);

    expect(touchEdge(document.body)).toBe(true);
    expect(touchEdge(screen.getByRole('button', { name: '뒤로 가기' }))).toBe(
      false,
    );
  });
});
