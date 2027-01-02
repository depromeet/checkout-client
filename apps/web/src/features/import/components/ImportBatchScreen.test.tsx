// 잡으려는 실패: 올리는 중 · 담지 못함 · 모두 중복 · 정리 중을 서로 바꿔 그리는 것, 뺀 중복을 개수에 넣거나 알리지 않는 것,
// 다른 담기의 중복 수를 붙이는 것, 하나라도 남았는데 100% 로 보이는 것, 새로고침한 뒤 진행이 사라지는 것,
// 보여 줄 담기가 없는데 빈 화면에 남는 것, 담을 수 없어 뺀 수를 옮긴 화면에서 알리지 않는 것,
// 다 끝났는데 결과를 보이지 않거나 확인을 알리지 않는 것, 확인한 순간 보던 결과가 사라지고 컬렉션으로 튕기는 것,
// 정리 중인데 확인을 보내는 것, 담지 못한 개수 · 남은 개수를 틀리게 보이는 것, [다른 이미지 고르기]가 사진첩을 열지 않는 것,
// [담은 이미지 보기]가 전체 목록으로 가지 않는 것, 확인이 필요한 개수를 알리지 않는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import * as importApi from '@/features/import/import-api';
import { importMutationKeys } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

const { replace, back, route } = vi.hoisted(() => ({
  replace: vi.fn(),
  back: vi.fn(),
  route: { search: '' },
}));
const router = { replace, back };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(route.search),
}));

beforeEach(() => {
  replace.mockReset();
  back.mockReset();
  route.search = '';
  vi.spyOn(importApi, 'confirmBatch').mockResolvedValue(null);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const count = (used: number, limit: number) => ({
  used,
  limit,
  resetAt: '2027-01-04T00:00:00+09:00',
});
const limits = getImportLimitsSchema.parse({
  save: count(0, 20),
  retry: count(0, 20),
  reclassify: count(0, 20),
  saveByType: { link: count(1, 500), image: count(194, 500) },
});
const me = myInfoSchema.parse({
  memberId: 1,
  nickname: '나현',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

const batch = {
  batchId: 7,
  type: 'IMAGE',
  status: 'PROCESSING',
  totalCount: 214,
  finishedCount: 213,
  failedCount: 0,
  attentionCount: 0,
  createdAt: '2026-12-28T03:00:00Z',
};
const image = (name: string) => ({
  image: new Blob([name]),
  originalHash: name.repeat(64),
});

interface RenderOptions {
  current: unknown;
  /** 이 기기에서 한 담기 — 없으면 새로고침했거나 다른 기기에서 담은 것이다 */
  save?: () => Promise<unknown>;
}

/**
 * React Query 는 바뀐 상태를 다음 타이머에 알리고, React 는 `act` 가 끝나야 그린다.
 * 확인(I-9)이 끝나 진행 상황을 비운 것까지 그리게 `act` 를 나눠 몇 번 돌린다
 */
async function flush() {
  for (let turn = 0; turn < 5; turn += 1)
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

async function renderScreen({ current, save }: RenderOptions) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(
    importKeys.currentBatch,
    getCurrentBatchSchema.parse({ batch: current }),
  );
  queryClient.setQueryData(itemQueries.limits().queryKey, limits);
  queryClient.setQueryData(memberQueries.me().queryKey, me);
  if (save !== undefined)
    void queryClient
      .getMutationCache()
      .build(queryClient, {
        mutationKey: importMutationKeys.saveImages,
        mutationFn: save,
      })
      // 세 장을 골랐고 두 장은 같은 이미지다
      .execute([image('a'), image('b'), image('a')])
      .catch(() => undefined);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionAddMenuRequest>
        <CollectionAddMenu hideUnfinished={false}>
          <ImportBatchScreen />
        </CollectionAddMenu>
      </CollectionAddMenuRequest>
    </QueryClientProvider>,
  );
  await flush();
  return queryClient;
}

const heading = () => screen.getByRole('heading', { level: 2 });
const progress = () => screen.getByRole('progressbar', { name: '담은 비율' });

describe('ImportBatchScreen', () => {
  it('올리는 동안에는 겹친 이미지를 뺀 수로 0% 를 보인다', async () => {
    await renderScreen({ current: null, save: () => new Promise(() => {}) });
    expect(heading()).toHaveTextContent(
      '중복 1개를 제외한 이미지 2개를 담고 있어요',
    );
    expect(progress()).toHaveTextContent('0% 완료');
    expect(replace).not.toHaveBeenCalled();
  });

  it('담은 뒤에는 서버의 개수와 비율, 이번에 뺀 중복 수를 보인다', async () => {
    await renderScreen({
      current: batch,
      save: () =>
        Promise.resolve({ kind: 'started', batch, duplicateCount: 2 }),
    });
    expect(heading()).toHaveTextContent(
      '중복 2개를 제외한 이미지 214개를 담고 있어요',
    );
    // 213/214 = 99.5%
    expect(progress()).toHaveTextContent('99% 완료');
    expect(importApi.confirmBatch).not.toHaveBeenCalled();
  });

  it('다른 담기로 바뀌었으면 앞서 뺀 중복 수를 붙이지 않는다', async () => {
    await renderScreen({
      current: { ...batch, batchId: 8 },
      save: () =>
        Promise.resolve({ kind: 'started', batch, duplicateCount: 2 }),
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담고 있어요$/);
  });

  it('이 기기에서 담지 않았어도 진행을 보인다', async () => {
    await renderScreen({ current: { ...batch, type: 'LINK' } });
    expect(heading()).toHaveTextContent(/^링크 214개를 담고 있어요$/);
  });

  it('올리다 실패하면 담지 못했다고 알린다', async () => {
    await renderScreen({
      current: null,
      save: () => Promise.reject(new Error('실패')),
    });
    expect(heading()).toHaveTextContent('이미지를 담지 못했어요');
    expect(screen.getByText('잠시 후 다시 시도해 주세요.')).toBeInTheDocument();
    // 세 장 중 두 장은 같은 이미지라 두 장으로 센다
    expect(screen.getByText('담지 못한 이미지')).toBeInTheDocument();
    expect(screen.getByText('2개')).toBeInTheDocument();
  });

  it('모두 이미 담은 이미지면 새로 담을 것이 없다고 알린다', async () => {
    await renderScreen({
      current: null,
      save: () => Promise.resolve({ kind: 'allDuplicate' }),
    });
    expect(heading()).toHaveTextContent('새로 담을 이미지가 없어요');

    const openPicker = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: '다른 이미지 고르기' }));
    expect(openPicker).toHaveBeenCalledTimes(1);
  });

  it('다 끝나면 결과를 보이고 확인을 알린다 — 확인한 뒤에도 결과가 남는다', async () => {
    const queryClient = await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(importApi.confirmBatch).toHaveBeenCalledExactlyOnceWith(7);
    // 확인하면 배너가 볼 진행 상황은 비워진다
    expect(queryClient.getQueryData(importKeys.currentBatch)).toEqual({
      batch: null,
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(screen.getByRole('definition')).toHaveTextContent('306 / 500');
    expect(screen.queryByText(/담지 못한/)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('[담은 이미지 보기]는 컬렉션 전체 목록으로 간다', async () => {
    await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(
      screen.getByRole('link', { name: '담은 이미지 보기' }),
    ).toHaveAttribute('href', '/collection/all');
  });

  it('보고 있는 동안 끝나면 결과로 바뀐다', async () => {
    const queryClient = await renderScreen({ current: batch });
    expect(progress()).toBeInTheDocument();
    act(() => {
      queryClient.setQueryData(
        importKeys.currentBatch,
        getCurrentBatchSchema.parse({
          batch: { ...batch, status: 'DONE', finishedCount: 214 },
        }),
      );
    });
    await flush();
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(importApi.confirmBatch).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('확인을 알리지 못해도 결과를 보인다', async () => {
    vi.spyOn(importApi, 'confirmBatch').mockRejectedValue(new Error('실패'));
    await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(replace).not.toHaveBeenCalled();
  });

  it('보여 줄 담기가 없으면 컬렉션으로 보낸다', async () => {
    await renderScreen({ current: null });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/collection');
  });

  it('확인이 필요한 것이 있으면 담은 개수와 함께 보이고 그 목록으로 잇는다', async () => {
    await renderScreen({
      current: {
        ...batch,
        status: 'DONE',
        finishedCount: 214,
        attentionCount: 2,
      },
    });
    expect(
      screen.getAllByRole('definition').map(({ textContent }) => textContent),
    ).toEqual(['214개', '306 / 500']);
    expect(
      screen.getByRole('link', { name: '확인이 필요한 이미지 2개' }),
    ).toHaveAttribute('href', '/collection/attention');
  });

  it('담을 수 없어 뺀 장수를 알린다', async () => {
    route.search = 'excluded=2';
    await renderScreen({ current: batch });
    expect(
      screen.getByText('담을 수 없는 이미지 2개는 제외했어요.'),
    ).toBeInTheDocument();
  });
});
