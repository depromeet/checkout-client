// 잡으려는 실패: 준비 중 · 담는 중 · 완료 · 실패를 서로 바꿔 알리는 것, 담는 중 배너를 눌러도 담는 중 화면으로 가지 않는 것,
// 보여 줄 담기가 없는데 배너가 남는 것, 이미 본 실패 · 결과를 배너가 다시 알리는 것,
// 다른 화면에 있는 동안 모두 중복인 것을 알게 됐는데 말없이 사라지는 것, 누르면 뺀 중복 수를 잃는 것,
// 뺄 것을 골라야 하는데 준비 중에서 멈춘 것처럼 보이는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchBanner } from '@/features/import/components/ImportBatchBanner';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import * as importApi from '@/features/import/import-api';
import {
  importMutationKeys,
  type SaveImagesInput,
} from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

beforeEach(() => {
  vi.useFakeTimers();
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
  /** 담으려고 고른 것 — 기본은 이미 준비한 이미지다 */
  input?: SaveImagesInput;
}

async function setup({
  current = NO_BATCH,
  save,
  input = { kind: 'images', images: [] },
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
      aiTransferAgreed: true,
    }),
  );
  if (save !== undefined)
    void client
      .getMutationCache()
      .build(client, {
        mutationKey: importMutationKeys.saveImages,
        mutationFn: save,
      })
      .execute(input)
      .catch(() => undefined);
  const view = (screenName: 'collection' | 'saving') => (
    <QueryClientProvider client={client}>
      {screenName === 'collection' ? (
        <ImportBatchBanner />
      ) : (
        <CollectionAddMenuRequest>
          <CollectionAddMenu hideApp={false} hideImage={false}>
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

  it('준비하는 동안 몇 장을 준비했는지 보이고, 누르면 담는 중 화면으로 간다', async () => {
    const { client } = await setup({
      save: () => new Promise(() => {}),
      input: { kind: 'files', files: [new File([], 'a'), new File([], 'b')] },
    });
    await act(async () => {
      await client
        .getMutationCache()
        .build(client, {
          mutationKey: importMutationKeys.prepareImage,
          mutationFn: () =>
            Promise.resolve({ kind: 'rejected', reason: 'gif' }),
        })
        .execute(undefined);
    });
    await advance(10);
    expect(
      screen.getByRole('link', { name: /이미지 담는 중\s*준비 중 1\/2/ }),
    ).toHaveAttribute('href', '/collection/saving');
  });

  it('담을 수 있는 장수를 넘으면 몇 장을 빼야 하는지 알리고, [선택하기]로 담는 중 화면에 간다', async () => {
    const images = [1, 2, 3, 4, 5].map((id) => ({
      image: new Blob(),
      originalHash: `hash-${id}`,
    }));
    await setup({
      save: () =>
        Promise.resolve({
          kind: 'overLimit',
          previews: images.map((prepared, index) => ({
            prepared,
            previewUrl: `blob:${index}`,
          })),
          images,
          limit: 2,
        }),
    });
    expect(screen.getByText('이미지 담기 대기 중')).toBeInTheDocument();
    expect(screen.getByText('3개 이상 제외해 주세요')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '선택하기' })).toHaveAttribute(
      'href',
      '/collection/saving',
    );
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
    expect(screen.getByRole('link', { name: '결과 보기' })).toHaveAttribute(
      'href',
      '/collection/saving',
    );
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

  it('모두 이미 담은 이미지면 알리고, 그 화면을 보고 오면 다시 알리지 않는다', async () => {
    // 그사이 다른 기기에서 담는 중이면 안내를 본 뒤에 그 진행을 보인다
    const { show } = await setup({
      current: batchOf(2),
      save: () => Promise.resolve({ kind: 'allDuplicate' }),
    });
    expect(screen.getByText('이미지 담기 완료')).toBeInTheDocument();
    expect(screen.getByText('모두 담아둔 이미지예요')).toBeInTheDocument();
    await show('saving');
    expect(
      screen.getByRole('heading', { name: '새로 담을 이미지가 없어요' }),
    ).toBeInTheDocument();
    await show('collection');
    expect(
      screen.getByRole('link', { name: /이미지 담는 중\s*50% 완료/ }),
    ).toBeInTheDocument();
  });

  it('이 기기에서 담은 것이면 뺀 중복 수를 그대로 보인다', async () => {
    const { show } = await setup({
      current: batchOf(2),
      save: () =>
        Promise.resolve({
          kind: 'started',
          batch: batchOf(2).batch,
          duplicateCount: 3,
        }),
    });
    await show('saving');
    expect(
      screen.getByRole('heading', { name: /중복 3개를 제외한/ }),
    ).toBeInTheDocument();
  });
});
