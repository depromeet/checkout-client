// 잡으려는 실패: 입구를 지나 대화를 받는 동안 로딩 없이 빈 화면인 것(#356)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import ChatPage from '@/app/chat/page';
import { chatQueries } from '@/features/chat/chat-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

describe('ChatPage', () => {
  it('대화를 받는 동안 로딩을 보인다', () => {
    const client = makeQueryClient();
    // 대화 조회가 끝나지 않은 동안을 본다 — 끝나지 않는 조회를 먼저 걸어 두면 화면은 그 조회를 기다린다(흉내 없음, C-35)
    void client.prefetchQuery({
      queryKey: chatQueries.current().queryKey,
      queryFn: () => new Promise<never>(() => {}),
    });
    render(
      <QueryClientProvider client={client}>
        <ChatPage />
      </QueryClientProvider>,
    );

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
  });
});
