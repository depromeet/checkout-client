// 잡으려는 실패: 연타 거르기를 붙인 mutate 가 그릴 때마다 새 함수라, 효과 의존성에 넣은 화면(상세 진입의 조회 기록 등)이 다시 그릴 때마다 또 보내는 것.
// 키에 id 를 넣어 그릴 때마다 새 배열이어도 같은 키면 같은 함수여야 한다. 훅을 그려야 보이는 성질이라 훅을 시험한다(C-44 예외).
// 화면이 <Activity> 로 숨겨진 동안(다른 탭) 요청이 끝나면 끝난 뒤 처리(입력창 되돌리기 등)가 안 도는 것 — mutate 콜백은 화면이 구독할 때만 불린다(#174).
import { Activity, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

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

describe('연타 거르기 mutateAsyncOnce', () => {
  /** 끝나는 때를 시험이 정하는 요청 — `fail` 은 보낸 요청을 모두 실패시킨다 */
  function deferredSend() {
    const rejects: ((error: Error) => void)[] = [];
    const mutationFn = (_question: string) =>
      new Promise<string>((_, reject) => {
        rejects.push(reject);
      });
    return {
      mutationFn,
      sentCount: () => rejects.length,
      fail: (error: Error) => rejects.forEach((reject) => reject(error)),
    };
  }

  it('같은 요청이 진행 중이면 보내지 않고 undefined 다', () => {
    const { mutationFn } = deferredSend();
    const { result } = renderWithClient(
      () => useSingleFlightMutation({ mutationKey: ['send'], mutationFn }),
      {},
    );

    let first: Promise<string> | undefined;
    let second: Promise<string> | undefined;
    act(() => {
      first = result.current.mutateAsyncOnce('질문');
      second = result.current.mutateAsyncOnce('질문');
    });

    expect(first).toBeInstanceOf(Promise);
    expect(second).toBeUndefined();
  });

  it('화면이 숨겨진 동안 실패해도 프로미스로 끝난 뒤 처리가 돈다 — mutate 콜백은 불리지 않는다', async () => {
    const { mutationFn, sentCount, fail } = deferredSend();
    const queryClient = new QueryClient();
    const onAsyncError = vi.fn();
    const onMutateError = vi.fn();
    let sendAsync: (value: string) => Promise<string> | undefined = () =>
      undefined;
    let sendWithCallback: (value: string) => void = () => {};
    function Sender() {
      const viaAsync = useSingleFlightMutation({
        mutationKey: ['async'],
        mutationFn,
      });
      const viaCallback = useSingleFlightMutation({
        mutationKey: ['callback'],
        mutationFn,
      });
      sendAsync = viaAsync.mutateAsyncOnce;
      sendWithCallback = (value) =>
        viaCallback.mutate(value, { onError: onMutateError });
      return null;
    }
    const screenIn = (mode: 'visible' | 'hidden') => (
      <QueryClientProvider client={queryClient}>
        <Activity mode={mode}>
          <Sender />
        </Activity>
      </QueryClientProvider>
    );
    const view = render(screenIn('visible'));

    act(() => {
      sendWithCallback('질문');
      const sending = sendAsync('질문');
      if (sending === undefined) throw new Error('걸러지면 안 된다');
      sending.catch(onAsyncError);
    });
    // 요청 함수는 뮤테이션이 한 틱 뒤에 부른다 — 둘 다 보내진 뒤 숨기고 실패시킨다
    await waitFor(() => expect(sentCount()).toBe(2));
    view.rerender(screenIn('hidden'));
    fail(new Error('막힘'));
    await waitFor(() => expect(onAsyncError).toHaveBeenCalledTimes(1));
    view.rerender(screenIn('visible'));

    expect(onMutateError).not.toHaveBeenCalled();
  });
});
