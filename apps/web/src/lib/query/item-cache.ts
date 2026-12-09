import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { CurrentChatPage } from '@/lib/api/get-current-chat.schema';
import { removeCollectionItem } from '@/lib/query/collection-cache';
import {
  invalidateImportLists,
  removeImportCards,
} from '@/lib/query/import-cache';
import { chatKeys, collectionKeys } from '@/lib/query/item-cache-keys';

/**
 * 링크를 새로 저장했으면 첫 쪽을 저장물이 있는 것으로 바꾼다 — 인사 문구로 바뀌고 보내기가 켜진다 (CHAT-05).
 * 저장에 성공했으면 저장물이 하나 이상이다. C-1 다시 받기가 실패해도 0개 화면에 남지 않게 먼저 맞춘다
 */
export function markHasSavedItems<P>(
  data: InfiniteData<CurrentChatPage, P> | undefined,
): InfiniteData<CurrentChatPage, P> | undefined {
  if (data === undefined) return data;
  const [latest, ...older] = data.pages;
  if (latest === undefined) return data;
  return {
    ...data,
    pages: [{ ...latest, hasSavedItems: true }, ...older],
  };
}

export function invalidateCurrentChat(queryClient: QueryClient) {
  return queryClient.invalidateQueries({
    queryKey: chatKeys.current,
  });
}

/**
 * 링크를 새로 저장했을 때(가져오기 I-1) 채팅에 알린다 — 저장물이 있는 것으로 먼저 바꾸고 C-1 을 다시 받아 서버 값으로 맞춘다.
 * C-1 의 `hasSavedItems` 는 정리 전 · 정리 중인 저장물도 센다(서버 `be/api-chat.md`). 채팅 화면이 떠 있지 않으면 낡았다고만 표시해 들어올 때 받는다
 */
export function syncSavedItemToChat(queryClient: QueryClient) {
  queryClient.setQueryData<InfiniteData<CurrentChatPage>>(
    chatKeys.current,
    markHasSavedItems,
  );
  return invalidateCurrentChat(queryClient);
}

export async function syncDeletedItem(
  queryClient: QueryClient,
  itemId: number,
) {
  await Promise.all([
    queryClient.cancelQueries({ queryKey: collectionKeys.lists }),
    queryClient.cancelQueries({ queryKey: collectionKeys.summary }),
  ]);
  removeCollectionItem(queryClient, itemId);
  removeImportCards(queryClient, [itemId]);
  // 가져오기 탭 개수(I-2 첫 쪽 counts)는 서버만 안다 — 카드는 바로 빼고 개수는 다시 받는다
  invalidateImportLists(queryClient);
  // 상세 화면에서 빠져나가기 전에는 404 를 받지 않도록 낡았다고만 표시한다
  void queryClient.invalidateQueries({
    queryKey: collectionKeys.detail(itemId),
    refetchType: 'none',
  });
  void queryClient.invalidateQueries({ queryKey: chatKeys.all });
}
