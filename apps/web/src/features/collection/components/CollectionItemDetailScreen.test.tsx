// 잡으려는 실패: 앱 안에서 눌러 들어와 상세를 받는 동안 로딩 없이 빈 화면인 것(#180), 기다리는 동안 뒤로 가기 머리까지 사라지는 것,
// 한 번 받지 못한 상세가 나갔다 들어와도 실패로 남는 것, 보고 있는 동안 지워진 저장물에 머무는 것,
// 동의를 철회해 분류가 멈췄는데 상세를 계속 다시 받는 것,
// 서버가 페이지를 그리며 로그인 없이 내 정보를 물어 401 을 받고, 브라우저가 그 부분을 다시 그리는 것(React 오류 419, #537)
import { Activity } from 'react';

import { type QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { z } from 'zod';

import { collectionQueries } from '@/features/collection/collection-queries';
import { CollectionItemDetailScreen } from '@/features/collection/components/CollectionItemDetailScreen';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import { collectionItemNavigation } from '@/features/collection/utils';
import {
  type MyInfo,
  myInfoSchema,
} from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { type ItemDetail, getItemSchema } from '@/lib/api/get-item.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';

const { router, api } = vi.hoisted(() => ({
  router: { back: vi.fn(), replace: vi.fn() },
  api: {
    getItem: vi.fn<() => Promise<ItemDetail>>(),
    getMyInfo: vi.fn<() => Promise<MyInfo>>(),
  },
}));
vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/features/collection/collection-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getItem: api.getItem,
  recordItemView: async () => null,
}));
vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getMyInfo: api.getMyInfo,
}));

const ITEM = getItemSchema.parse({
  itemId: 7,
  title: '주말 브런치 맛집 정리',
  thumbnailUrl: null,
  platform: 'BLOG',
  platformName: '블로그',
  savedAt: '2026-12-12T03:00:00Z',
  originalUrl: 'https://example.com/post',
  confirmed: true,
  bookmarked: false,
  memo: null,
  category: { code: 'ETC', name: '기타' },
  processStatus: 'DONE',
  failReason: null,
  retry: 'HIDDEN',
  linkOnly: false,
  reclassify: 'HIDDEN',
  reclassifyResult: null,
} satisfies z.input<typeof getItemSchema>);

const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '회원',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-12-01T00:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

/** 다시 보내도 결과가 같은 실패 — 되풀이하지 않아 바로 실패한다 */
const refused = (status: number, code: string) =>
  new ApiError({
    kind: 'http',
    message: '실패',
    url: '/api/v1/items/7',
    status,
    code,
  });

beforeEach(() => {
  vi.resetAllMocks();
  Object.defineProperty(window, 'navigation', {
    value: { canGoBack: true },
    configurable: true,
  });
});
afterEach(() => {
  vi.useRealTimers();
  Reflect.deleteProperty(window, 'navigation');
});

interface ScreenProps {
  client: QueryClient;
  /** 다른 화면에 가 있으면 숨긴다 — Next 가 화면을 옮길 때 하는 것과 같다 */
  mode: 'visible' | 'hidden';
}

function Screen({ client, mode }: ScreenProps) {
  return (
    <QueryClientProvider client={client}>
      <CollectionReturnToast>
        <Activity mode={mode}>
          <CollectionItemDetailScreen
            itemId={7}
            navigation={collectionItemNavigation('all', null)}
          />
        </Activity>
      </CollectionReturnToast>
    </QueryClientProvider>
  );
}

function renderScreen() {
  const client = makeQueryClient();
  client.setQueryData(memberQueries.me().queryKey, ME);
  const view = render(<Screen client={client} mode="visible" />);
  return {
    client,
    move: (mode: ScreenProps['mode']) =>
      view.rerender(<Screen client={client} mode={mode} />),
  };
}

const title = () => screen.findByRole('heading', { name: ITEM.title ?? '' });
const backButton = () => screen.getByRole('button', { name: '뒤로 가기' });

describe('CollectionItemDetailScreen', () => {
  it('서버에서 그릴 때는 내 정보를 묻지 않고 뒤로 가기 머리와 로딩을 그린다', () => {
    api.getMyInfo.mockReturnValue(new Promise(() => {}));

    const html = renderToString(
      <Screen client={makeQueryClient()} mode="visible" />,
    );

    expect(api.getMyInfo).not.toHaveBeenCalled();
    expect(html).toContain('뒤로 가기');
    expect(html).toContain('불러오는 중');
  });

  it('상세를 받는 동안 뒤로 가기 머리와 로딩을 보인다', () => {
    api.getItem.mockReturnValue(new Promise(() => {}));

    renderScreen();

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(backButton()).toBeVisible();
  });

  it('받지 못하면 뒤로 가기는 두고 알리고, [다시 불러오기]로 받는다', async () => {
    api.getItem.mockRejectedValue(refused(400, 'INVALID_INPUT'));
    renderScreen();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      '정보를 불러오지 못했어요.',
    );
    expect(backButton()).toBeVisible();
    api.getItem.mockResolvedValue(ITEM);

    await userEvent.click(
      screen.getByRole('button', { name: '다시 불러오기' }),
    );

    expect(await title()).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('받지 못했던 상세에 다시 들어오면 새로 받아 보인다', async () => {
    api.getItem.mockRejectedValue(refused(400, 'INVALID_INPUT'));
    const { move } = renderScreen();
    await screen.findByRole('alert');

    move('hidden');
    api.getItem.mockResolvedValue(ITEM);
    move('visible');

    expect(await title()).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('동의를 철회한 동안에는 분류 결과를 확인하지 않고, 다시 동의하면 이어서 확인한다', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.getItem.mockResolvedValue({ ...ITEM, reclassify: 'IN_PROGRESS' });
    const { client } = renderScreen();
    await title();
    act(() =>
      client.setQueryData(memberQueries.me().queryKey, {
        ...ME,
        aiTransferAgreed: false,
      }),
    );
    api.getItem.mockClear();

    await act(() => vi.advanceTimersByTimeAsync(12_000));
    expect(api.getItem).not.toHaveBeenCalled();

    act(() => client.setQueryData(memberQueries.me().queryKey, ME));
    await act(() => vi.advanceTimersByTimeAsync(6_000));
    expect(api.getItem).toHaveBeenCalledOnce();
  });

  it('보고 있는 동안 지워지면 알리고 앞 화면으로 돌아간다', async () => {
    api.getItem.mockResolvedValue(ITEM);
    const { client } = renderScreen();
    await title();
    api.getItem.mockRejectedValue(refused(404, 'ITEM_NOT_FOUND'));

    await act(() =>
      client.invalidateQueries({
        queryKey: collectionQueries.detail(7).queryKey,
      }),
    );

    expect(
      await screen.findByText('정보를 찾을 수 없어요.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(router.back).toHaveBeenCalledOnce());
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  });
});
