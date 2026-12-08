// 잡으려는 실패: 불러오는 동안 영역 자리가 비거나, 실패가 안 보이거나, [다시 시도하기]가 다시 받지 않고 같은 실패를 그대로 보이는 것,
// 로그인이 끝나 로그인 화면으로 옮기는 중에 실패 문구 · 화면별 오류 UI 가 비치는 것,
// 옮겨 가지 않는 401(재발급 뒤 다시 401)에 아무것도 안 그려 화면이 안내 없이 멈추는 것(#67)
import { QueryClientProvider, useSuspenseQuery } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import type { QueryErrorRenderer } from '@/components/query-boundary/QueryErrorBoundary';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';
import { makeQueryClient } from '@/lib/query/get-query-client';

const FAILURE = new ApiError({
  kind: 'http',
  message: '요청을 처리하지 못했어요.',
  url: '/members/me',
  status: 400,
  code: 'BAD_REQUEST',
});

const UNAUTHORIZED_FAILURE = new ApiError({
  kind: 'http',
  message: '로그인이 필요해요.',
  url: '/members/me',
  status: 401,
  code: 'UNAUTHORIZED',
});

const SESSION_EXPIRED = new SessionExpiredError(UNAUTHORIZED_FAILURE);

interface NicknameProps {
  queryFn: () => Promise<string>;
}

function Nickname({ queryFn }: NicknameProps) {
  const { data } = useSuspenseQuery({ queryKey: ['nickname'], queryFn });
  return <p>{data}</p>;
}

function renderBoundary(
  queryFn: () => Promise<string>,
  renderError?: QueryErrorRenderer,
) {
  render(
    <QueryClientProvider client={makeQueryClient()}>
      <QueryBoundary fallback={<p>불러오는 중</p>} renderError={renderError}>
        <Nickname queryFn={queryFn} />
      </QueryBoundary>
    </QueryClientProvider>,
  );
}

// 일부러 실패를 던진다 — React 가 잡은 오류를 console.error 로 찍는다(C-49)
beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('QueryBoundary', () => {
  it('불러오는 동안 fallback 을 그리고, 받으면 안을 그린다', async () => {
    renderBoundary(() => Promise.resolve('체크아웃'));

    expect(screen.getByText('불러오는 중')).toBeInTheDocument();
    expect(await screen.findByText('체크아웃')).toBeInTheDocument();
  });

  it('실패하면 그 영역에 문구를 띄우고, [다시 시도하기]가 다시 받는다', async () => {
    const queryFn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(FAILURE)
      .mockResolvedValueOnce('체크아웃');
    renderBoundary(queryFn);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '요청을 처리하지 못했어요.',
    );

    await userEvent.click(
      screen.getByRole('button', { name: '다시 시도하기' }),
    );

    expect(await screen.findByText('체크아웃')).toBeInTheDocument();
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('화면별 오류 UI에 원래 오류와 다시 받는 함수를 넘긴다', async () => {
    const queryFn = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(FAILURE)
      .mockResolvedValueOnce('체크아웃');
    const renderError = vi.fn<QueryErrorRenderer>(({ retry }) => (
      <button type="button" onClick={retry}>
        다시 불러오기
      </button>
    ));
    renderBoundary(queryFn, renderError);

    await userEvent.click(
      await screen.findByRole('button', { name: '다시 불러오기' }),
    );
    expect(renderError).toHaveBeenLastCalledWith({
      error: FAILURE,
      retry: expect.any(Function),
    });
    expect(await screen.findByText('체크아웃')).toBeInTheDocument();
    expect(queryFn).toHaveBeenCalledTimes(2);
  });

  it('로그인이 끝나 옮기는 중이면 실패 문구 없이 비워 둔다', async () => {
    renderBoundary(() => Promise.reject(SESSION_EXPIRED));

    await waitFor(() =>
      expect(screen.queryByText('불러오는 중')).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: '다시 시도하기' }),
    ).not.toBeInTheDocument();
  });

  it('로그인이 끝나 옮기는 중이면 화면별 오류 UI 도 그리지 않는다', async () => {
    const renderError = vi.fn<QueryErrorRenderer>(() => <p>못 불러왔어요</p>);
    renderBoundary(() => Promise.reject(SESSION_EXPIRED), renderError);

    await waitFor(() =>
      expect(screen.queryByText('불러오는 중')).not.toBeInTheDocument(),
    );
    expect(renderError).not.toHaveBeenCalled();
  });

  it('옮겨 가지 않는 401 은 다른 실패처럼 문구와 [다시 시도하기]를 그린다', async () => {
    renderBoundary(() => Promise.reject(UNAUTHORIZED_FAILURE));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '로그인이 필요해요.',
    );
    expect(
      screen.getByRole('button', { name: '다시 시도하기' }),
    ).toBeInTheDocument();
  });
});
