// 잡으려는 실패: 정리가 더 끝났는데 비율 · 현황 · 목록이 옛 값인 것, 더 끝난 것이 없는데 목록을 계속 다시 받는 것,
// 동의를 철회했거나 다 끝났는데 5초마다 계속 부르는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchWatcher } from '@/features/import/components/ImportBatchWatcher';
import * as importApi from '@/features/import/import-api';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';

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

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

async function setup({ aiTransferAgreed = true } = {}) {
  const client = makeQueryClient();
  client.setQueryData(importKeys.currentBatch, batchOf(1));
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
  render(
    <QueryClientProvider client={client}>
      <ImportBatchWatcher />
    </QueryClientProvider>,
  );
  await advance(10);
  return client;
}

describe('ImportBatchWatcher', () => {
  it('정리 중이면 5초마다 받고 더 끝났을 때만 현황 · 목록을 다시 받으며, 끝나면 멈춘다', async () => {
    const get = vi
      .spyOn(importApi, 'getCurrentBatch')
      .mockResolvedValueOnce(batchOf(1))
      .mockResolvedValueOnce(batchOf(2))
      .mockResolvedValueOnce(batchOf(4, 'DONE'));
    const client = await setup();
    const invalidate = vi.spyOn(client, 'invalidateQueries');

    await advance(5_000);
    expect(get).toHaveBeenCalledTimes(1);
    expect(invalidate).not.toHaveBeenCalled();

    await advance(5_000);
    expect(client.getQueryData(importKeys.currentBatch)).toEqual(batchOf(2));
    expect(invalidate).toHaveBeenCalledWith({
      queryKey: collectionKeys.summary,
    });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: collectionKeys.lists });

    await advance(25_000);
    expect(get).toHaveBeenCalledTimes(3);
  });

  it('동의를 철회한 동안은 다시 받지 않는다', async () => {
    const get = vi.spyOn(importApi, 'getCurrentBatch');
    await setup({ aiTransferAgreed: false });
    await advance(20_000);
    expect(get).not.toHaveBeenCalled();
  });
});
