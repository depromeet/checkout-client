// 잡으려는 실패: 없는 저장물(404)에서 돌아갈 때 앞 기록이 있는데 목록을 바꿔 끼워 기록에 두 번 남기는 것,
// StrictMode 이중 실행으로 뒤로 가기를 두 번 해 두 칸 물러나는 것,
// 시트 · 창을 연 채 없는 저장물이 되면 그 창이 쌓은 기록만 걷히고 빈 화면에 갇히는 것,
// 없는 저장물에서 아무 안내 없이 돌아가는 것(#273), 동의 철회로 막힌 저장물을 "찾을 수 없다"고 알리는 것
import { StrictMode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import type { DetailLeaveReason } from '@/features/collection/utils';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

const BACK_HREF = '/collection/unconfirmed';

function renderMissing(
  canGoBack: boolean,
  reason: DetailLeaveReason = 'not-found',
) {
  Object.defineProperty(window, 'navigation', {
    value: { canGoBack },
    configurable: true,
  });
  return render(
    <StrictMode>
      <QueryClientProvider client={new QueryClient()}>
        <CollectionReturnToast>
          <CollectionMissingItem
            itemId={7}
            backHref={BACK_HREF}
            reason={reason}
          />
        </CollectionReturnToast>
      </QueryClientProvider>
    </StrictMode>,
  );
}

afterEach(() => {
  back.mockReset();
  replace.mockReset();
  Reflect.deleteProperty(window, 'navigation');
});

describe('CollectionMissingItem', () => {
  it('앞 기록이 있으면 StrictMode 에서도 뒤로 한 번만 간다', async () => {
    renderMissing(true);

    await vi.waitFor(() => expect(back).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(back).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });

  it('앞 기록이 없으면 진입 화면으로 바꿔 끼운다', async () => {
    renderMissing(false);

    await vi.waitFor(() => expect(replace).toHaveBeenCalledWith(BACK_HREF));
    expect(back).not.toHaveBeenCalled();
  });

  it('열린 창이 쌓은 기록이 있으면 그것부터 걷고 돌아간다', async () => {
    window.history.pushState(null, '', '/collection/items/7');
    // 공용 `useModalHistory` 가 창을 열 때 쌓는 칸
    window.history.pushState({ modalDialog: true }, '');
    const states: unknown[] = [];
    back.mockImplementation(() => states.push(window.history.state));

    renderMissing(true);

    await vi.waitFor(() => expect(back).toHaveBeenCalledOnce());
    expect(states).toEqual([null]);
  });

  it('없는 저장물에서 돌아가면 "정보를 찾을 수 없어요." 를 띄운다', async () => {
    renderMissing(true);

    expect(await screen.findByRole('status')).toHaveTextContent(
      '정보를 찾을 수 없어요.',
    );
  });

  it('동의 철회로 막힌 저장물은 돌아가기만 하고 알리지 않는다', async () => {
    renderMissing(true, 'stopped-by-consent');

    await vi.waitFor(() => expect(back).toHaveBeenCalled());
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
