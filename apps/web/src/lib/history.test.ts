// 잡으려는 실패: 화면을 떠날 때 앞 기록이 있는데 앞 화면을 바꿔 끼워 기록에 두 번 남기거나, 앞 기록이 없는데 뒤로 가 앱 밖으로 나가는 것
import { afterEach, describe, expect, it, vi } from 'vitest';

import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

describe('goBackOrReplace', () => {
  const router = { back: vi.fn(), replace: vi.fn() };

  afterEach(() => {
    Reflect.deleteProperty(window, 'navigation');
    Reflect.deleteProperty(window.history, 'length');
    router.back.mockReset();
    router.replace.mockReset();
  });

  it.each([
    { canGoBack: true, back: 1, replace: 0 },
    { canGoBack: false, back: 0, replace: 1 },
  ])(
    'navigation.canGoBack 이 $canGoBack 이면 뒤로 $back 번 · 바꿔 끼우기 $replace 번',
    ({ canGoBack, back, replace }) => {
      Object.defineProperty(window, 'navigation', {
        value: { canGoBack },
        configurable: true,
      });
      // history.length 는 다른 사이트 기록까지 세 navigation 이 있으면 보지 않는다
      Object.defineProperty(window.history, 'length', {
        value: 5,
        configurable: true,
      });

      goBackOrReplace(router, ROUTES.collectionAll);

      expect(router.back).toHaveBeenCalledTimes(back);
      expect(router.replace).toHaveBeenCalledTimes(replace);
      if (replace > 0)
        expect(router.replace).toHaveBeenCalledWith(ROUTES.collectionAll);
    },
  );

  it.each([
    { length: 2, back: 1, replace: 0 },
    { length: 1, back: 0, replace: 1 },
  ])(
    'navigation 이 없는 브라우저는 history.length $length 로 판단한다',
    ({ length, back, replace }) => {
      expect('navigation' in window).toBe(false);
      Object.defineProperty(window.history, 'length', {
        value: length,
        configurable: true,
      });

      goBackOrReplace(router, ROUTES.collectionAll);

      expect(router.back).toHaveBeenCalledTimes(back);
      expect(router.replace).toHaveBeenCalledTimes(replace);
    },
  );
});
