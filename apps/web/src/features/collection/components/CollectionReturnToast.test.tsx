// 잡으려는 실패: 지웠는데 "정보를 삭제했어요." 를 띄우지 않는 것, 실패를 알리지 않는 것,
// 이미 없는 저장물(404)을 실패로 알리는 것, 다른 뮤테이션의 결과에 반응하는 것,
// 주소로 들어온 없는 저장물에서 다른 문서로 돌아가면 "정보를 찾을 수 없어요." 가 사라지는 것, 넘긴 알림을 두 번 띄우는 것(#273)
import {
  MutationObserver,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { deleteMutationKey } from '@/features/collection/collection-queries';
import {
  CollectionReturnToast,
  useNotifyMissingItem,
} from '@/features/collection/components/CollectionReturnToast';
import { ApiError } from '@/lib/api/api-error';

/** 없는 저장물에서 돌아가는 쪽(`CollectionMissingItem`) 대신 알림만 보낸다 */
function NotifyMissingButton() {
  const notifyMissingItem = useNotifyMissingItem();
  return (
    <button type="button" onClick={notifyMissingItem}>
      돌아가기
    </button>
  );
}

function renderToast() {
  const client = new QueryClient();
  const view = render(
    <QueryClientProvider client={client}>
      <CollectionReturnToast>
        <NotifyMissingButton />
      </CollectionReturnToast>
    </QueryClientProvider>,
  );
  return { client, unmount: view.unmount };
}

afterEach(() => window.sessionStorage.clear());

/** 뮤테이션 캐시에 그 키의 요청을 하나 돌린다 — 화면이 쓰는 훅 대신 결과만 만든다 */
async function runMutation(
  client: QueryClient,
  mutationKey: readonly unknown[],
  mutationFn: () => Promise<null>,
) {
  const observer = new MutationObserver(client, { mutationKey, mutationFn });
  await act(() => observer.mutate().catch(() => null));
}

function apiError(status: number) {
  return new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7',
    status,
    code: null,
  });
}

describe('CollectionReturnToast', () => {
  it('지우면 "정보를 삭제했어요." 를 띄운다', async () => {
    const { client } = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.resolve(null),
    );

    expect(screen.getByRole('status')).toHaveTextContent('정보를 삭제했어요.');
  });

  it('실패하면 "삭제에 실패했어요." 를 띄운다', async () => {
    const { client } = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.reject(apiError(500)),
    );

    expect(screen.getByRole('status')).toHaveTextContent('삭제에 실패했어요.');
  });

  it('이미 없는 저장물(404) · 다른 뮤테이션의 결과는 알리지 않는다', async () => {
    const { client } = renderToast();

    await runMutation(client, deleteMutationKey(7), () =>
      Promise.reject(apiError(404)),
    );
    await runMutation(client, ['collection', 'bookmark', 7], () =>
      Promise.resolve(null),
    );

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('없는 저장물을 알린 뒤 문서를 떠나면 돌아간 문서가 "정보를 찾을 수 없어요." 를 이어 띄운다', () => {
    const leaving = renderToast();
    fireEvent.click(screen.getByRole('button', { name: '돌아가기' }));
    window.dispatchEvent(new Event('pagehide'));
    leaving.unmount();

    renderToast();

    expect(screen.getByRole('status')).toHaveTextContent(
      '정보를 찾을 수 없어요.',
    );
  });

  it('넘긴 알림은 한 번만 띄우고, 알리지 않고 떠난 문서는 넘기지 않는다', () => {
    const leaving = renderToast();
    fireEvent.click(screen.getByRole('button', { name: '돌아가기' }));
    window.dispatchEvent(new Event('pagehide'));
    leaving.unmount();
    // 넘긴 알림을 꺼내 띄운 문서도 스스로 알린 것은 없어 떠날 때 다시 넘기지 않는다
    const returned = renderToast();
    window.dispatchEvent(new Event('pagehide'));
    returned.unmount();

    renderToast();

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
