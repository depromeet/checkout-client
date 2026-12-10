// 잡으려는 실패: 없는 저장물(404)에서 돌아갈 때 앞 기록이 있는데 목록을 바꿔 끼워 기록에 두 번 남기는 것,
// StrictMode 이중 실행으로 뒤로 가기를 두 번 해 두 칸 물러나는 것
import { StrictMode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';

const back = vi.fn();
const replace = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ back, replace }),
}));

const BACK_HREF = '/collection/unconfirmed';

function renderMissing(canGoBack: boolean) {
  Object.defineProperty(window, 'navigation', {
    value: { canGoBack },
    configurable: true,
  });
  return render(
    <StrictMode>
      <QueryClientProvider client={new QueryClient()}>
        <CollectionMissingItem itemId={7} backHref={BACK_HREF} />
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
});
