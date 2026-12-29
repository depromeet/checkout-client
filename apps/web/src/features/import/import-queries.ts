import { useEffect, useEffectEvent } from 'react';

import {
  infiniteQueryOptions,
  matchQuery,
  type QueryClient,
  type QueryFunctionContext,
  type QueryKey,
  queryOptions,
  skipToken,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import type { ImportStatus } from '@/features/import/api/get-import-status.schema';
import type { UploadImageResult } from '@/features/import/api/upload-image.schema';
import {
  getImportItems,
  getImportStatus,
  saveImage,
  saveItem,
  uploadImage,
} from '@/features/import/import-api';
import type { PreparedImage } from '@/features/import/import-image';
import {
  isUploadedImageGone,
  prependToPages,
  STATUS_POLL_INTERVAL_MS,
  statusChanges,
  statusPollInterval,
  toSaveErrorKind,
  withCounts,
  withSavedCardCount,
} from '@/features/import/utils';
import type { ImportFilter } from '@/lib/api/get-import-items.schema';
import type { ImportCard, ItemDailyLimit } from '@/lib/api/import-card.schema';
import {
  IMPORT_FILTERS,
  invalidateImportLists,
  removeImportCards,
  replaceImportCards,
  updateImportPages,
} from '@/lib/query/import-cache';
import { syncSavedItemToChat } from '@/lib/query/item-cache';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import {
  invalidateItemLimits,
  setImageLimit,
  setItemLimit,
} from '@/lib/query/item-queries';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 가져오기 조회 팩토리 · 뮤테이션 훅 — 서버 호출은 import-api.ts, 판단 · 캐시 바꾸기 계산은 utils.ts 에 있다.
// I-3 다시 정리 · I-4 한도는 컬렉션 상세에서도 쓰는 공용 item-queries.ts 가 맡는다.
// 조회는 화면이 바로 부른다 — 목록은 `useSuspenseInfiniteQuery(importQueries.items(filter))`,
// 정리 상태 확인은 `useQuery(importQueries.status(ids, lastSavedAt))` + `useApplyImportStatus(onCompleted)` (C-23 · C-26 · C-17 예외)

/** I-2 의 `cursor`. 첫 쪽은 null */
type ImportPageParam = string | null;
const FIRST_PAGE: ImportPageParam = null;

interface CheckedStatus extends ImportStatus {
  /** 요청 뒤에 추가된 카드와 서버에서 지워진 카드를 구별한다. */
  requestedIds: readonly number[];
}

/**
 * 확인할 ID 가 바뀌어 새로 생긴 상태 확인 쿼리가 처음 갖는 값. 빈 결과라 받은 것이 없다.
 * 이 값을 "방금 받은 것"으로 두어(`initialDataUpdatedAt` · `staleTime`) 새 쿼리가 바로 부르지 않고 확인 간격(`statusPollInterval`) 뒤에 처음 부른다 —
 * 저장 직후에는 1초, 그 밖에는 5초. 서버 명세 I-5 웹 흐름 "간격은 앞 응답을 받은 때부터 센다" — ID 는 응답을 받거나 목록이 바뀐 바로 뒤에 바뀐다
 */
const NOTHING_CHECKED: CheckedStatus = {
  requestedIds: [],
  items: [],
  completedItemIds: [],
  counts: null,
};

export const importQueries = {
  all: importKeys.all,
  /**
   * I-2 정리 상태 목록. 최근 저장순, `fetchNextPage` 가 다음 쪽을 받는다.
   * 상태 확인 간격보다 오래된 목록은 탭에 다시 들어올 때 새로 받는다 — 다른 화면에 있는 동안, 또 동의를 철회한 동안은
   * 상태 확인(I-5)이 멈춰 그사이 바뀐 칩이 옛 값으로 남는다(#348, PRD 4-1 제약).
   * 0 으로 두면 처음 받은 바로 뒤에 같은 목록을 읽는 컴포넌트가 붙으며 한 번 더 받는다
   */
  items: (filter: ImportFilter) =>
    infiniteQueryOptions({
      queryKey: importKeys.items(filter),
      queryFn: ({
        pageParam,
        signal,
      }: QueryFunctionContext<QueryKey, ImportPageParam>) =>
        getImportItems({ filter, cursor: pageParam, signal }),
      initialPageParam: FIRST_PAGE,
      getNextPageParam: (page) => page.nextCursor,
      staleTime: STATUS_POLL_INTERVAL_MS,
    }),
  /**
   * I-5 정리 상태 확인. 확인할 카드의 ID(`pollingItemIds`)를 넘기면 5초마다 확인한다.
   * 가져오기에서 링크를 저장한 뒤 10초 동안은 1초마다 확인한다 — 방금 담은 카드의 정리 시작을 빨리 보인다(서버 파트 확인).
   * `lastSavedAt` 은 마지막으로 링크를 저장한 시각, 없으면 null. 간격은 부를 때마다 지금 시각으로 다시 정해 10초가 지나면 저절로 5초가 된다
   * 확인할 카드가 없으면 빈 배열 — 키에 ID 없이 조회를 끈다(C-23).
   * 컬렉션에서는 마지막 저장 시각을 null 로 넘겨 처음부터 5초 간격을 쓴다(#349).
   * ID 가 바뀌면 키가 바뀌어 앞 쿼리의 보내는 중인 요청은 취소된다 — 한 번에 하나만 보낸다.
   * 받은 카드를 목록에 넣고 정리 완료를 알리는 일은 `useApplyImportStatus` 가 한다 — queryFn 은 값만 돌려준다
   */
  status: (itemIds: readonly number[], lastSavedAt: number | null) =>
    queryOptions({
      queryKey:
        itemIds.length === 0
          ? [...importQueries.all, 'status']
          : [...importQueries.all, 'status', itemIds],
      queryFn:
        itemIds.length === 0
          ? skipToken
          : async ({ signal }): Promise<CheckedStatus> => ({
              ...(await getImportStatus(itemIds, signal)),
              requestedIds: itemIds,
            }),
      initialData: NOTHING_CHECKED,
      initialDataUpdatedAt: () => Date.now(),
      staleTime: () => statusPollInterval(lastSavedAt, Date.now()),
      refetchInterval:
        itemIds.length === 0
          ? false
          : () => statusPollInterval(lastSavedAt, Date.now()),
      // 실패해도 다음 간격 뒤 확인이 이어진다 — 앱 기본 재시도까지 받으면 실패 직후 1 · 2초 간격으로 더 부른다.
      // 스펙 I-5 웹 흐름 "간격은 앞 응답(실패 포함)을 받은 때부터 센다"
      retry: false,
      gcTime: 0,
    }),
};

/** ID 와 상관없이 모든 정리 상태 확인 쿼리 — 구독에서 어느 쿼리의 응답인지 알아볼 때 쓴다 */
const STATUS_QUERIES = { queryKey: [...importQueries.all, 'status'] };

// ── 캐시 고치기 ───────────────────────────────────────
// 가져오기 화면의 계산은 utils.ts, 공용 카드 교체 · 제거는 import-cache.ts 에 있다.

/** 두 목록 캐시에 있는 카드 전부 — 상태 확인 응답과 비교할 때 쓴다 */
function cachedCards(queryClient: QueryClient): ImportCard[] {
  return IMPORT_FILTERS.flatMap((filter) => {
    const data = queryClient.getQueryData(importQueries.items(filter).queryKey);
    return data === undefined ? [] : data.pages.flatMap((page) => page.items);
  });
}

/**
 * 새로 저장한 카드를 전체 목록 맨 위에 붙인다 — 컬렉션의 상태 확인이 이 목록에서 확인할 카드를 찾는다(#408).
 * 받는 중이던 응답에는 새 카드가 없을 수 있어, 그 요청을 취소하고 다시 받는다.
 * 목록을 아직 받지 못했으면 붙일 곳이 없어 처음부터 다시 받는다. 이때 무효화로는 보내 둔 요청을 그대로 기다려 `resetQueries` 를 쓴다
 */
function prependCard(queryClient: QueryClient, card: ImportCard) {
  const { queryKey } = importQueries.items('ALL');
  if (queryClient.getQueryData(queryKey) === undefined) {
    void queryClient.resetQueries({ queryKey });
    return;
  }
  updateImportPages(queryClient, 'ALL', (pages) => prependToPages(pages, card));
  if (queryClient.isFetching({ queryKey }) > 0)
    void queryClient.invalidateQueries({ queryKey });
}

/**
 * 상태 확인 응답을 목록 캐시에 넣는다. 고르기 전에 지금 목록과 비교해, 이번 응답으로 새로 끝난 카드만 돌려준다(`statusChanges`).
 * 목록에 없는 카드는 더하지 않고, 끝난 카드는 두 목록에서 뺀다. 탭 개수는 받은 `counts` 로 바꾼다
 */
function applyStatus(queryClient: QueryClient, status: CheckedStatus) {
  const changes = statusChanges(cachedCards(queryClient), status);
  replaceImportCards(queryClient, status.items);
  // I-5 에서 지운 ID 는 items 와 completedItemIds 양쪽에 없다. 확인을 멈추되 완료로 알리지 않는다.
  const remainingIds = new Set(status.items.map((card) => card.itemId));
  removeImportCards(
    queryClient,
    status.requestedIds.filter((id) => !remainingIds.has(id)),
  );
  const { counts } = status;
  if (counts !== null)
    for (const filter of IMPORT_FILTERS)
      updateImportPages(queryClient, filter, (pages) =>
        withCounts(pages, counts),
      );
  if (changes.refetchUnclassified)
    void queryClient.invalidateQueries({
      queryKey: importQueries.items('UNCLASSIFIED').queryKey,
    });
  // 미분류로 정리가 끝난 저장물도 컬렉션에 들어간다(S-1 · S-2).
  if (changes.completedItemIds.length > 0 || changes.refetchUnclassified) {
    void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
    void queryClient.invalidateQueries({
      queryKey: collectionKeys.summary,
    });
  }
  return changes.completedItemIds;
}

// ── 정리 상태 확인 ────────────────────────────────────

/**
 * 정리 상태 확인(I-5) 응답을 받을 때마다 목록 캐시에 넣고, 이번에 정리가 끝난 카드가 있으면 `onCompleted` 를 그 ID 로 부른다 —
 * 화면이 정리 완료 토스트를 띄운다. 화면이 `useQuery(importQueries.status(ids, lastSavedAt))` 옆에서 부른다.
 *
 * 쿼리 캐시의 받음 알림을 구독한다(C-18) — 처음 그릴 때 · 다시 들어올 때 · StrictMode 에서는 돌지 않고 새 응답마다 한 번 돈다.
 * `onCompleted` 는 구독 콜백 안에서 불려 토스트 state 를 바꿔도 된다(효과 본문이 아니다).
 * `onCompleted` 는 `useEffectEvent` 로 감싸 늘 최신 함수를 부른다 — 어떤 함수를 넘겨도 구독은 `queryClient` 가 바뀔 때만 다시 건다.
 * 직접 넣은 값(`setQueryData`, `manual`)은 서버 응답이 아니라 건너뛴다.
 * 확인할 ID 가 바뀌면 키도 바뀌어 해시 하나로 고를 수 없다 — 키 앞부분(`['import', 'status']`)으로 고른다.
 * 같은 응답을 두 번 반영해도 알림 · 다시 받기가 되풀이되지 않게 목록과 비교해 고른다(`statusChanges`)
 */
export function useApplyImportStatus(onCompleted: (itemIds: number[]) => void) {
  const queryClient = useQueryClient();
  const handleCompleted = useEffectEvent(onCompleted);
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        if (event.action.manual === true) return;
        if (!matchQuery(STATUS_QUERIES, event.query)) return;
        const status = queryClient.getQueryData<CheckedStatus>(
          event.query.queryKey,
        );
        if (status === undefined) return;
        const completed = applyStatus(queryClient, status);
        if (completed.length > 0) handleCompleted(completed);
      }),
    [queryClient],
  );
}

// ── 변경 ─────────────────────────────────────────────

/**
 * 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다 (useSingleFlightMutation).
 * 상태 확인 간격을 정할 때 마지막 저장 시각도 이 키로 뮤테이션 캐시에서 찾는다(C-27)
 */
export const importMutationKeys = {
  save: ['import', 'save'] as const,
  uploadImage: ['import', 'upload-image'] as const,
  saveImage: ['import', 'save-image'] as const,
};

/**
 * I-1 링크 저장. 새로 저장하면 전체 목록 맨 위에 붙이고 '오늘 N개 남음'을 고친다.
 * 새로 저장하면 채팅에도 알린다(`syncSavedItemToChat`) — 저장물이 0개였으면 인사 문구로 바뀌고 보내기가 켜진다(PRD CHAT-05).
 * 이미 저장한 링크(`alreadySaved`)는 목록을 건드리지 않는다 — 화면이 결과의 `item` 으로 팝업을 띄운다.
 * 실패는 `toSaveErrorKind(error)` 로 화면 상태를 고른다.
 */
export function useSaveItem() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.save,
    mutationFn: saveItem,
    onSuccess: (result) => {
      if (!result.alreadySaved) {
        prependCard(queryClient, result.item);
        // 탭 개수는 상태 확인(I-5)에서만 바뀌어, 첫 응답까지 카드 1장과 "전체 0" 이 함께 보였다(#203) — 카드와 같이 올린다
        for (const filter of IMPORT_FILTERS)
          updateImportPages(queryClient, filter, withSavedCardCount);
        void syncSavedItemToChat(queryClient);
        // 정리 중인 개수가 늘어야 대시보드가 정리 결과를 확인하기 시작한다 (S-1 `inProgressCount`)
        void queryClient.invalidateQueries({
          queryKey: collectionKeys.summary,
        });
      }
      setItemLimit(queryClient, 'save', result.saveLimit);
    },
    // 한도 초과는 화면의 한도가 서버와 어긋났다는 뜻이다 — 다시 받아 입력을 끈다
    onError: (error) => {
      if (toSaveErrorKind(error) === 'limitExceeded')
        invalidateItemLimits(queryClient);
    },
  });
}

interface UploadImageInput {
  prepared: PreparedImage;
  /** 담지 않기로 한 이미지의 올리기를 멈춘다 */
  signal: AbortSignal;
}

/** I-10 이미지 올리기 — 저장물은 만들지 않아 고칠 캐시가 없다 */
export function useUploadImage() {
  return useMutation({
    mutationKey: importMutationKeys.uploadImage,
    mutationFn: ({ prepared, signal }: UploadImageInput) =>
      uploadImage(prepared, signal),
  });
}

export interface SavePickedImageInput {
  prepared: PreparedImage;
  /** 고르자마자 시작한 올리기. 이미 실패했으면 null — 담을 때 새로 올린다 */
  uploading: Promise<UploadImageResult> | null;
  memo: string;
}

/** 담기 결과. `duplicate` 는 이미 담은 이미지라 새로 담지 않은 것이다 */
export type SavePickedImageResult =
  | { kind: 'saved'; imageLimit: ItemDailyLimit }
  | { kind: 'duplicate'; itemId: number };

async function saveUploadedImage(
  uploaded: UploadImageResult,
  memo: string,
): Promise<SavePickedImageResult> {
  if (uploaded.alreadySaved)
    return { kind: 'duplicate', itemId: uploaded.savedItemId };
  const saved = await saveImage({ imageId: uploaded.imageId, memo });
  return saved.alreadySaved
    ? { kind: 'duplicate', itemId: saved.item.itemId }
    : { kind: 'saved', imageLimit: saved.imageLimit };
}

/**
 * 고른 이미지 담기 — 올리기(I-10)가 끝나기를 기다려 담는다(I-11). 이미 실패했거나 올린 지 24시간이 지났으면 다시 올린다.
 * 기다리는 도중에 실패하면 다시 올리지 않고 바로 알린다 — 통신이 멈췄을 때 기다리는 시간이 두 배가 되지 않게 한다.
 * 메모가 있으면 정리 전으로, 없으면 정리가 끝난 채로 담겨 가져오기 · 컬렉션 목록을 모두 다시 받는다.
 * I-11 은 컬렉션 카드를 줘서 링크처럼 가져오기 목록에 바로 붙일 수 없다
 */
export function useSavePickedImage() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.saveImage,
    mutationFn: async ({
      prepared,
      uploading,
      memo,
    }: SavePickedImageInput): Promise<SavePickedImageResult> => {
      const uploaded = await (uploading ?? uploadImage(prepared));
      try {
        return await saveUploadedImage(uploaded, memo);
      } catch (error) {
        if (!isUploadedImageGone(error)) throw error;
        return saveUploadedImage(await uploadImage(prepared), memo);
      }
    },
    onSuccess: (result) => {
      if (result.kind !== 'saved') return;
      setImageLimit(queryClient, result.imageLimit);
      invalidateImportLists(queryClient);
      void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
      void queryClient.invalidateQueries({ queryKey: collectionKeys.summary });
      void syncSavedItemToChat(queryClient);
    },
    onError: (error) => {
      if (toSaveErrorKind(error) === 'limitExceeded')
        invalidateItemLimits(queryClient);
    },
  });
}
