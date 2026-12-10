// 잡으려는 실패: 상세 [뒤로 가기]가 앞 기록이 있는데 목록을 바꿔 끼워 기록에 두 번 남기거나, 앞 기록이 없는데 뒤로 가 앱 밖으로 나가는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

const BACK_HREF = '/collection/bookmarked';

afterEach(() => {
  back.mockReset();
  replace.mockReset();
  Reflect.deleteProperty(window, 'navigation');
});

describe('CollectionItemDetailHeader', () => {
  it.each([
    { canGoBack: true, back: 1, replace: 0 },
    { canGoBack: false, back: 0, replace: 1 },
  ])(
    '앞 기록이 $canGoBack 이면 뒤로 $back 번 · 진입 화면으로 바꿔 끼우기 $replace 번',
    async ({ canGoBack, back: backTimes, replace: replaceTimes }) => {
      Object.defineProperty(window, 'navigation', {
        value: { canGoBack },
        configurable: true,
      });
      const user = userEvent.setup();
      render(<CollectionItemDetailHeader backHref={BACK_HREF} />);

      await user.click(screen.getByRole('button', { name: '뒤로 가기' }));

      expect(back).toHaveBeenCalledTimes(backTimes);
      expect(replace).toHaveBeenCalledTimes(replaceTimes);
      if (replaceTimes > 0) expect(replace).toHaveBeenCalledWith(BACK_HREF);
    },
  );
});
