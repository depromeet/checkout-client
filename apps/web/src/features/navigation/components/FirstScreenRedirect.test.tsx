// 잡으려는 실패: 받은 대화의 저장물 값과 다른 화면으로 보내는 것, 받는 동안이나 옮기는 동안 빈 화면인 것(#477),
// 못 받은 실패를 캐시에 남겨 채팅 탭을 처음 눌렀을 때 다시 받지 않고 실패 화면이 뜨는 것(#461)
import { QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { chatQueries } from '@/features/chat/chat-queries';
import { FirstScreenRedirect } from '@/features/navigation/components/FirstScreenRedirect';
import { ApiError } from '@/lib/api/api-error';
import {
  type CurrentChatPage,
  getCurrentChatSchema,
} from '@/lib/api/get-current-chat.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const router = { prefetch: vi.fn(), replace: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
}));

// 대화 조회는 늘 낡은 것으로 봐(staleTime 0) 캐시에 심어도 다시 받는다 — 받는 중 · 성공 · 실패를 여기서 만든다
const getCurrentChat = vi.fn<() => Promise<CurrentChatPage>>();
vi.mock('@/features/chat/chat-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/chat/chat-api')>()),
  getCurrentChat: () => getCurrentChat(),
}));

const buildPage = (hasSavedItems: boolean) =>
  getCurrentChatSchema.parse({
    chatId: null,
    hasSavedItems,
    hasProcessingItems: false,
    dailyLimit: { used: 0, limit: 30, resetAt: '2026-12-30T15:00:00Z' },
    messages: [],
    hasMore: false,
  });

function renderRedirect() {
  const queryClient = makeQueryClient();
  const buildScreen = () => (
    <QueryClientProvider client={queryClient}>
      <FirstScreenRedirect />
    </QueryClientProvider>
  );
  const { rerender } = render(buildScreen());
  return { queryClient, rerender: () => rerender(buildScreen()) };
}

beforeEach(() => {
  router.replace.mockReset();
  getCurrentChat.mockReset();
});

describe('FirstScreenRedirect', () => {
  it.each([
    [true, '/chat'],
    [false, '/collection'],
  ])(
    '저장물이 있나(%s)에 따라 %s 로 한 번만 보내고, 옮기는 동안 로딩을 보인다',
    async (hasSavedItems, to) => {
      getCurrentChat.mockResolvedValue(buildPage(hasSavedItems));
      const { rerender } = renderRedirect();
      await waitFor(() => expect(router.replace).toHaveBeenCalledWith(to));

      rerender();

      expect(router.replace).toHaveBeenCalledTimes(1);
      expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    },
  );

  it('받는 동안은 로딩을 보이고 보내지 않는다', () => {
    getCurrentChat.mockReturnValue(new Promise(() => {}));
    renderRedirect();

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('못 받으면 컬렉션으로 보내고, 떠날 때 실패를 캐시에서 지운다', async () => {
    getCurrentChat.mockRejectedValue(
      new ApiError({
        kind: 'http',
        message: '요청을 처리하지 못했어요.',
        url: '/chats/current',
        status: 400,
        code: 'BAD_REQUEST',
      }),
    );
    const { queryClient } = renderRedirect();
    await waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith('/collection'),
    );

    cleanup();

    expect(
      queryClient.getQueryState(chatQueries.current().queryKey),
    ).toBeUndefined();
  });
});
