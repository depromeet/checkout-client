// 잡으려는 실패: 앱에서 탭을 옮길 때 지나온 탭이 방문 기록에 쌓이는 것, 브라우저의 탭 이동까지 바뀌는 것
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { useAppTabNavigation } from '@/features/navigation/useAppTabNavigation';
import type { TabRoute } from '@/features/navigation/utils';

const replace = vi.fn();
const pathname = vi.hoisted(() => ({ current: '/collection' }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => pathname.current,
}));

/** 탭을 누른다. 링크의 이동을 막았는지 돌려준다 */
function pressTab(target: TabRoute) {
  const preventDefault = vi.fn();
  const { result } = renderHook(() => useAppTabNavigation());
  result.current(target, { preventDefault });
  return preventDefault.mock.calls.length > 0;
}

function stubApp() {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
    `Mozilla/5.0 ${toAppUserAgent('1.1.0')}`,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  replace.mockReset();
  pathname.current = '/collection';
  Reflect.deleteProperty(window, 'navigation');
});

describe('useAppTabNavigation', () => {
  it('앱에서 다른 탭으로 가면 지금 탭을 바꿔 끼운다', () => {
    stubApp();

    expect(pressTab('/mypage')).toBe(true);
    expect(replace).toHaveBeenCalledWith('/mypage');
  });

  it('앱에서 챗봇으로 가면 밑에 있는 챗봇으로 돌아간다', () => {
    stubApp();
    const go = vi.spyOn(window.history, 'go').mockReturnValue();
    Object.defineProperty(window, 'navigation', {
      value: {
        currentEntry: { index: 1 },
        entries: () => [
          { url: 'https://check-out.dev/chat' },
          { url: 'https://check-out.dev/collection' },
        ],
      },
      configurable: true,
    });

    expect(pressTab('/chat')).toBe(true);
    expect(go).toHaveBeenCalledWith(-1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('앱의 챗봇에서 다른 탭으로 가면 링크 그대로 쌓는다', () => {
    stubApp();
    pathname.current = '/chat';

    expect(pressTab('/collection')).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });

  it('브라우저에서는 링크 그대로다', () => {
    expect(pressTab('/mypage')).toBe(false);
    expect(replace).not.toHaveBeenCalled();
  });
});
