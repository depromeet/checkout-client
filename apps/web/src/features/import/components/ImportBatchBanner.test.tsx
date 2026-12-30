// 잡으려는 실패: 담는 중 · 완료 · 실패를 서로 바꿔 알리는 것, 담는 중 배너를 눌러도 담는 중 화면으로 가지 않는 것,
// 보여 줄 담기가 없는데 배너가 남는 것, 이미 본 실패 · 결과를 배너가 다시 알리는 것, 정리가 더 끝났는데 현황 · 목록이 옛 값인 것,
// 동의를 철회했거나 다 끝났는데 5초마다 계속 부르는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchBanner } from '@/features/import/components/ImportBatchBanner';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import { ImportBatchWatcher } from '@/features/import/components/ImportBatchWatcher';
import * as importApi from '@/features/import/import-api';
import { importMutationKeys } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.useFakeTimers();
  push.mockReset();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const batchOf = (finishedCount: number, status = 'PROCESSING') =>
  getCurrentBatchSchema.parse({
    batch: {
      batchId: 7,
      type: 'IMAGE',
      status,
      totalCount: 4,
      finishedCount,
      failedCount: 1,
      attentionCount: 0,
      createdAt: '2026-12-28T03:00:00Z',
    },
  });
const LIMIT = { used: 4, limit: 500, resetAt: '2027-01-04T00:00:00+09:00' };
const NO_BATCH = getCurrentBatchSchema.parse({ batch: null });

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

interface SetupOptions {
  current?: typeof NO_BATCH;
  save?: () => Promise<unknown>;
  aiTransferAgreed?: boolean;
}

async function setup({
  current = NO_BATCH,
  save,
  aiTransferAgreed = true,
}: SetupOptions) {
  const client = makeQueryClient();
  client.setQueryData(importKeys.currentBatch, current);
  client.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: LIMIT,
      retry: LIMIT,
      reclassify: LIMIT,
      saveByType: { link: LIMIT, image: LIMIT },
    }),
  );
  client.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse({
      memberId: 1,
      nickname: '나현',
      loginProvider: 'KAKAO',
      email: null,
      joinedAt: '2026-11-20T01:00:00Z',
      termsAgreementRequired: false,
      aiTransferAgreed,
    }),
  );
  if (save !== undefined)
    void client
      .getMutationCache()
      .build(client, {
        mutationKey: importMutationKeys.saveImages,
        mutationFn: save,
      })
      .execute([])
      .catch(() => undefined);
  const view = (screenName: 'collection' | 'saving') => (
    <QueryClientProvider client={client}>
      <ImportBatchWatcher />
      {screenName === 'collection' ? (
        <ImportBatchBanner />
      ) : (
        <CollectionAddMenuRequest>
          <CollectionAddMenu hideUnfinished={false}>
            <ImportBatchScreen />
          </CollectionAddMenu>
        </CollectionAddMenuRequest>
      )}
    </QueryClientProvider>
  );
  const { rerender } = render(view('collection'));
  await advance(10);
  return {
    client,
    show: async (screenName: 'collection' | 'saving') => {
      rerender(view(screenName));
      await advance(10);
    },
  };
}

describe('ImportBatchBanner', () => {
  it('담은 것이 없으면 그리지 않는다', async () => {
    await setup({});
    expect(screen.queryByText(/담/)).not.toBeInTheDocument();
  });

  it('올리는 동안에도 담는 중이라고 알리고, 누르면 담는 중 화면으로 간다', async () => {
    await setup({ save: () => new Promise(() => {}) });
    expect(
      screen.getByRole('link', { name: /이미지 담는 중\s*0% 완료/ }),
    ).toHaveAttribute('href', '/collection/saving');
  });

  it('정리가 끝나면 담은 개수와 [결과 보기]를 보인다 — 정리 실패는 세지 않는다', async () => {
    await setup({ current: batchOf(4, 'DONE') });
    expect(screen.getByText('이미지 담기 완료')).toBeInTheDocument();
    expect(screen.getByText('4개 완료')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '결과 보기' }));
    expect(push).toHaveBeenCalledExactlyOnceWith('/collection/saving');
  });

  it('담지 못하면 알리고, 그 화면을 보고 오면 다시 알리지 않는다', async () => {
    const { show } = await setup({
      save: () => Promise.reject(new Error('실패')),
    });
    expect(screen.getByText('이미지 담기 실패')).toBeInTheDocument();
    expect(screen.getByText('이미지를 담지 못했어요')).toBeInTheDocument();

    await show('saving');
    expect(
      screen.getByRole('heading', { name: '이미지를 담지 못했어요' }),
    ).toBeInTheDocument();
    await show('collection');
    expect(screen.queryByText('이미지 담기 실패')).not.toBeInTheDocument();
  });

  it('결과를 보고 오면 완료를 다시 알리지 않는다', async () => {
    vi.spyOn(importApi, 'confirmBatch').mockResolvedValue(null);
    const { show } = await setup({ current: batchOf(4, 'DONE') });
    await show('saving');
    expect(
      screen.getByRole('heading', { name: '이미지 4개를 담았어요' }),
    ).toBeInTheDocument();
    await show('collection');
    expect(screen.queryByText('이미지 담기 완료')).not.toBeInTheDocument();
  });
});

describe('ImportBatchWatcher', () => {
  it('정리 중이면 5초마다 받아 비율을 고치고 현황 · 목록을 다시 받으며, 끝나면 멈춘다', async () => {
    const get = vi
      .spyOn(importApi, 'getCurrentBatch')
      .mockResolvedValueOnce(batchOf(1))
      .mockResolvedValueOnce(batchOf(2))
      .mockResolvedValueOnce(batchOf(4, 'DONE'));
    const { client } = await setup({ current: batchOf(1) });
    const invalidate = vi.spyOn(client, 'invalidateQueries');

    await advance(5_000);
    // 더 끝난 것이 없으면 다시 받지 않는다
    expect(invalidate).not.toHaveBeenCalled();
    expect(screen.getByText('25% 완료')).toBeInTheDocument();

    await advance(5_000);
    expect(screen.getByText('50% 완료')).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: collectionKeys.summary,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: collectionKeys.lists });

    await advance(5_000);
    expect(screen.getByText('이미지 담기 완료')).toBeInTheDocument();
    await advance(20_000);
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('동의를 철회한 동안은 다시 받지 않는다', async () => {
    const get = vi.spyOn(importApi, 'getCurrentBatch');
    await setup({ current: batchOf(1), aiTransferAgreed: false });
    await advance(20_000);
    expect(get).not.toHaveBeenCalled();
  });
});
