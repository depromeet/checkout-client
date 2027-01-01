// 잡으려는 실패: 목록의 뒤로 가기가 앞 기록이 있는데 컬렉션을 새로 열어 거기서 뒤로 가면 목록으로 다시 들어가거나, 앞 기록이 없는데 뒤로 가 앱 밖으로 나가는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CollectionListTitleBar } from '@/features/collection/components/CollectionListTitleBar';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

afterEach(() => {
  back.mockReset();
  replace.mockReset();
  Reflect.deleteProperty(window, 'navigation');
});

describe('CollectionListTitleBar', () => {
  it.each([
    { canGoBack: true, back: 1, replace: 0 },
    { canGoBack: false, back: 0, replace: 1 },
  ])(
    '앞 기록이 $canGoBack 이면 뒤로 $back 번 · 컬렉션으로 바꿔 끼우기 $replace 번',
    async ({ canGoBack, back: backTimes, replace: replaceTimes }) => {
      Object.defineProperty(window, 'navigation', {
        value: { canGoBack },
        configurable: true,
      });
      const user = userEvent.setup();
      render(<CollectionListTitleBar title="전체" onPickCategory={null} />);

      await user.click(
        screen.getByRole('button', { name: '컬렉션으로 돌아가기' }),
      );

      expect(back).toHaveBeenCalledTimes(backTimes);
      expect(replace).toHaveBeenCalledTimes(replaceTimes);
      if (replaceTimes > 0) expect(replace).toHaveBeenCalledWith('/collection');
    },
  );
});
