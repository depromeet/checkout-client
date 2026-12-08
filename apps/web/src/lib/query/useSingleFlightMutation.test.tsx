// 잡으려는 실패: 연타 거르기를 붙인 mutate 가 그릴 때마다 새 함수라, 효과 의존성에 넣은 화면(상세 진입의 조회 기록 등)이 다시 그릴 때마다 또 보내는 것.
// 키에 id 를 넣어 그릴 때마다 새 배열이어도 같은 키면 같은 함수여야 한다. 훅을 그려야 보이는 성질이라 훅을 시험한다(C-44 예외).
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useSendQuestion } from '@/features/chat/chat-queries';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

function renderWithClient<TProps, TResult>(
  useHook: (props: TProps) => TResult,
  initialProps: TProps,
) {
  const queryClient = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(useHook, { wrapper, initialProps });
}

const send = (value: string) => Promise.resolve(value);

describe('연타 거르기 mutate', () => {
  it('키를 그릴 때마다 새 배열로 만들어도 같은 키면 같은 함수다', () => {
    const { result, rerender } = renderWithClient(
      ({ itemId }: { itemId: number }) =>
        useSingleFlightMutation({
          mutationKey: ['item', 'memo', itemId],
          mutationFn: send,
        }),
      { itemId: 1 },
    );
    const first = result.current.mutate;

    rerender({ itemId: 1 });

    expect(result.current.mutate).toBe(first);
  });

  it('키가 바뀌면 새 함수다 — 다른 저장물의 진행 중 요청과 섞이지 않는다', () => {
    const { result, rerender } = renderWithClient(
      ({ itemId }: { itemId: number }) =>
        useSingleFlightMutation({
          mutationKey: ['item', 'memo', itemId],
          mutationFn: send,
        }),
      { itemId: 1 },
    );
    const first = result.current.mutate;

    rerender({ itemId: 2 });

    expect(result.current.mutate).not.toBe(first);
  });

  it('질문 보내기의 mutate 도 다시 그려도 같은 함수다', () => {
    const { result, rerender } = renderWithClient(() => useSendQuestion(), {});
    const first = result.current.mutate;

    rerender({});

    expect(result.current.mutate).toBe(first);
  });
});
