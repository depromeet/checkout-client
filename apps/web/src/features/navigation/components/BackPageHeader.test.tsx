// 잡으려는 실패: 탭 밖 화면(마이페이지 · 약관 등)에 주소로 바로 들어와 [뒤로 가기]를 누르면 앞 기록이 없는데 뒤로 가 앱 밖(about:blank)으로 나가는 것,
// 앞 기록이 있는데 들어온 화면을 바꿔 끼워 기록에 두 번 남기는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

const BACK_HREF = '/mypage';

afterEach(() => {
  back.mockReset();
  replace.mockReset();
  Reflect.deleteProperty(window, 'navigation');
});

describe('BackPageHeader', () => {
  it.each([
    { canGoBack: true, back: 1, replace: 0 },
    { canGoBack: false, back: 0, replace: 1 },
  ])(
    '앞 기록이 $canGoBack 이면 뒤로 $back 번 · 들어오는 화면으로 바꿔 끼우기 $replace 번',
    async ({ canGoBack, back: backTimes, replace: replaceTimes }) => {
      Object.defineProperty(window, 'navigation', {
        value: { canGoBack },
        configurable: true,
      });
      const user = userEvent.setup();
      render(<BackPageHeader backHref={BACK_HREF}>계정 정보</BackPageHeader>);

      await user.click(screen.getByRole('button', { name: '뒤로 가기' }));

      expect(back).toHaveBeenCalledTimes(backTimes);
      expect(replace).toHaveBeenCalledTimes(replaceTimes);
      if (replaceTimes > 0) expect(replace).toHaveBeenCalledWith(BACK_HREF);
    },
  );
});
