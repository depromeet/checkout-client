import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type {
  ImportFilter,
  ImportItemsPage,
} from '@/lib/api/get-import-items.schema';
import type { ImportCard } from '@/lib/api/import-card.schema';
import { importKeys } from '@/lib/query/item-cache-keys';

export const IMPORT_FILTERS: readonly ImportFilter[] = ['ALL', 'UNCLASSIFIED'];

export function updateImportPages(
  queryClient: QueryClient,
  filter: ImportFilter,
  update: (pages: ImportItemsPage[]) => ImportItemsPage[],
) {
  queryClient.setQueryData<InfiniteData<ImportItemsPage>>(
    importKeys.items(filter),
    (data) =>
      data === undefined ? data : { ...data, pages: update(data.pages) },
  );
}

/** 같은 ID 의 카드를 받은 카드로 바꿔 끼운다. 목록에 없는 카드는 더하지 않는다 */
export function replaceInPages(
  pages: readonly ImportItemsPage[],
  cards: readonly ImportCard[],
): ImportItemsPage[] {
  const byId = new Map(cards.map((card) => [card.itemId, card]));
  return pages.map((page) => ({
    ...page,
    items: page.items.map((item) => byId.get(item.itemId) ?? item),
  }));
}

/** 정리 · 분류가 끝난 카드를 뺀다 */
export function removeFromPages(
  pages: readonly ImportItemsPage[],
  itemIds: readonly number[],
): ImportItemsPage[] {
  const removed = new Set(itemIds);
  return pages.map((page) => ({
    ...page,
    items: page.items.filter((item) => !removed.has(item.itemId)),
  }));
}

/** 같은 ID 의 카드를 두 목록에서 바꿔 끼운다 */
export function replaceImportCards(
  queryClient: QueryClient,
  cards: readonly ImportCard[],
) {
  for (const filter of IMPORT_FILTERS)
    updateImportPages(queryClient, filter, (pages) =>
      replaceInPages(pages, cards),
    );
}

/** 정리 실패 카드의 [다시 정리하기]를 끈다 — 다시 정리 한도를 다 썼을 때 */
export function blockRetryInPages(
  pages: readonly ImportItemsPage[],
): ImportItemsPage[] {
  return pages.map((page) => ({
    ...page,
    items: page.items.map((item) =>
      item.chip === 'FAILED' && item.retryable
        ? { ...item, retryable: false }
        : item,
    ),
  }));
}

/** 두 목록에서 정리 실패 카드의 [다시 정리하기]를 끈다 */
export function blockImportRetries(queryClient: QueryClient) {
  for (const filter of IMPORT_FILTERS)
    updateImportPages(queryClient, filter, blockRetryInPages);
}

/** 카드를 두 목록에서 뺀다 — 정리 · 분류가 끝났을 때, 컬렉션 상세에서 지웠을 때(S-10) */
export function removeImportCards(
  queryClient: QueryClient,
  itemIds: readonly number[],
) {
  for (const filter of IMPORT_FILTERS)
    updateImportPages(queryClient, filter, (pages) =>
      removeFromPages(pages, itemIds),
    );
}

export function invalidateImportLists(queryClient: QueryClient) {
  for (const filter of IMPORT_FILTERS)
    void queryClient.invalidateQueries({
      queryKey: importKeys.items(filter),
    });
}
