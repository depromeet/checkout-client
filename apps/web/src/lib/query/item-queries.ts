import {
  hashKey,
  type QueryClient,
  queryOptions,
  useQueryClient,
} from '@tanstack/react-query';

import type { ImportLimits } from '@/lib/api/get-import-limits.schema';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';
import { getImportLimits, retryItem } from '@/lib/api/item-api';
import {
  blockImportRetries,
  invalidateImportLists,
  replaceImportCards,
} from '@/lib/query/import-cache';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';
import { isLimitUsedUp } from '@/lib/query/utils';

/**
 * 한도가 다시 채워지는 시각(`resetAt`)이 지난 뒤 한도를 다시 받기까지 더 기다리는 시간.
 * 서버와 시계가 조금 어긋나도 채워진 뒤의 값을 받게 한다
 */
export const LIMIT_RESET_DELAY_MS = 1_000;

/** 한도가 다시 채워질 때까지 남은 시간(ms). 이미 지났으면 더 기다리는 시간만 */
export function msUntilReset(resetAt: string, now: number): number {
  return Math.max(Date.parse(resetAt) - now, 0) + LIMIT_RESET_DELAY_MS;
}

export const itemQueries = {
  /**
   * I-4 남은 한도. 다시 채워지는 시각이 지나면 저절로 다시 받는다.
   * 저장은 월요일, 다시 정리 · 재분류는 자정(한국 시간)에 채워져 가장 이른 시각을 본다
   */
  limits: () =>
    queryOptions({
      queryKey: importKeys.limits,
      queryFn: ({ signal }) => getImportLimits(signal),
      refetchInterval: (query) => {
        if (query.state.data === undefined) return false;
        const { save, retry, reclassify } = query.state.data;
        const now = Date.now();
        return Math.min(
          ...[save, retry, reclassify].map(({ resetAt }) =>
            msUntilReset(resetAt, now),
          ),
        );
      },
    }),
};

export function setItemLimit(
  queryClient: QueryClient,
  key: 'save' | 'retry' | 'reclassify',
  limit: ItemDailyLimit,
) {
  queryClient.setQueryData<ImportLimits>(importKeys.limits, (data) => {
    if (data === undefined) return data;
    const next = { ...data, [key]: limit };
    // 링크 저장 한도는 두 곳에 같은 값으로 온다 — 마이페이지가 옛 개수를 보이지 않게 함께 고친다
    if (key === 'save' && data.saveByType !== null)
      next.saveByType = { ...data.saveByType, link: limit };
    return next;
  });
}

/** 이번 주 이미지 한도를 I-11 응답 값으로 바꾼다. 서버가 아직 종류별 한도를 주지 않으면 그대로 둔다 */
export function setImageLimit(queryClient: QueryClient, image: ItemDailyLimit) {
  queryClient.setQueryData<ImportLimits>(importKeys.limits, (data) =>
    data === undefined || data.saveByType === null
      ? data
      : { ...data, saveByType: { ...data.saveByType, image } },
  );
}

export function invalidateItemLimits(queryClient: QueryClient) {
  void queryClient.invalidateQueries({
    queryKey: importKeys.limits,
  });
}

/**
 * I-3 다시 정리하기. 받아들이면 카드가 정리 전으로 돌아간다.
 * 상세는 바로 "정리 중"으로 바꾸고 다시 받는다 — 다시 받지 못해도 5초마다 확인이 이어져 결과를 놓치지 않는다.
 * 이번으로 한도를 다 썼으면 다른 카드 · 상세의 [다시 정리하기]도 옛 값(`retryable` · `retry`)이라 켜진 채 남는다 — 목록 카드는 바로 끄고,
 * 목록과 다른 상세는 다시 받아 서버 값과 맞춘다(#268)
 */
export function useRetryItem() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: [...importKeys.all, 'retry'],
    mutationFn: retryItem,
    onSuccess: (result, itemId) => {
      replaceImportCards(queryClient, [result.item]);
      setItemLimit(queryClient, 'retry', result.retryLimit);
      // 정리 중인 개수가 늘어 결과를 확인하기 시작한다 (S-1 `inProgressCount`)
      void queryClient.invalidateQueries({ queryKey: collectionKeys.summary });
      // 확인이 필요한 정보에서 눌렀으면 카드가 "정리 중"으로 바뀔 때까지 기다린다 — 그 사이 버튼이 다시 켜지지 않게. 안 보는 중이면 기다리지 않는다
      const attention = queryClient.invalidateQueries({
        queryKey: collectionKeys.attentions,
      });
      if (isLimitUsedUp(result.retryLimit))
        syncRetryLimitUsedUp(queryClient, itemId);
      queryClient.setQueryData<ItemDetail>(
        collectionKeys.detail(itemId),
        (detail) =>
          detail === undefined ? detail : { ...detail, retry: 'IN_PROGRESS' },
      );
      void invalidateCollectionDetail(queryClient, itemId);
      return attention;
    },
    // 409(다시 정리할 수 없음) · 429(한도 소진)는 화면이 옛 상태를 보고 있다는 뜻이다 — 다시 받아 맞춘다
    onError: (_error, itemId) => {
      invalidateImportLists(queryClient);
      invalidateItemLimits(queryClient);
      void invalidateCollectionDetail(queryClient, itemId);
      void queryClient.invalidateQueries({
        queryKey: collectionKeys.attentions,
      });
    },
  });
}

function invalidateCollectionDetail(queryClient: QueryClient, itemId: number) {
  return queryClient.invalidateQueries({
    queryKey: collectionKeys.detail(itemId),
  });
}

/** 누른 저장물의 상세는 위에서 따로 다시 받는다 */
function syncRetryLimitUsedUp(queryClient: QueryClient, itemId: number) {
  blockImportRetries(queryClient);
  invalidateImportLists(queryClient);
  const pressedHash = hashKey(collectionKeys.detail(itemId));
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.details,
    predicate: (query) => query.queryHash !== pressedHash,
  });
}
