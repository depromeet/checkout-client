// 잡으려는 실패: 올리는 중 · 담지 못함 · 모두 중복 · 정리 중을 서로 바꿔 그리는 것, 뺀 중복을 개수에 넣거나 알리지 않는 것,
// 다른 담기의 중복 수를 붙이는 것, 하나라도 남았는데 100% 로 보이는 것, 새로고침한 뒤 진행이 사라지는 것,
// 보여 줄 담기가 없는데 빈 화면에 남는 것, 담을 수 없어 뺀 수를 옮긴 화면에서 알리지 않는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import { importMutationKeys } from '@/features/import/import-queries';
import { importKeys } from '@/lib/query/item-cache-keys';

const { replace, route } = vi.hoisted(() => ({
  replace: vi.fn(),
  route: { search: '' },
}));
const router = { replace, back: vi.fn() };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(route.search),
}));

beforeEach(() => {
  replace.mockReset();
  route.search = '';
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

async function renderScreen({ current, save }: RenderOptions) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(
    importKeys.currentBatch,
    getCurrentBatchSchema.parse({ batch: current }),
  );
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
  await act(async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <ImportBatchScreen />
      </QueryClientProvider>,
    );
    // React Query 는 바뀐 상태를 다음 타이머에 알린다
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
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
  });

  it('모두 이미 담은 이미지면 새로 담을 것이 없다고 알린다', async () => {
    await renderScreen({
      current: null,
      save: () => Promise.resolve({ kind: 'allDuplicate' }),
    });
    expect(heading()).toHaveTextContent('새로 담을 이미지가 없어요');
  });

  it('보여 줄 담기가 없으면 컬렉션으로 보낸다', async () => {
    await renderScreen({ current: null });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/collection');
  });

  it('담을 수 없어 뺀 장수를 알린다', async () => {
    route.search = 'excluded=2';
    await renderScreen({ current: batch });
    expect(
      screen.getByText('담을 수 없는 이미지 2개는 제외했어요.'),
    ).toBeInTheDocument();
  });
});
