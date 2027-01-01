import { useEffect, useRef } from 'react';

import {
  hashKey,
  type Mutation,
  type MutationState,
  type QueryClient,
  queryOptions,
  useMutation,
  useMutationState,
  useQueryClient,
} from '@tanstack/react-query';

import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import type { UploadImageResult } from '@/features/import/api/upload-image.schema';
import {
  confirmBatch,
  createImageBatch,
  createLinkBatch,
  getCurrentBatch,
  type LinkBatchSource,
  saveImage,
  saveItem,
  uploadImage,
} from '@/features/import/import-api';
import {
  type PreparedImage,
  prepareImage,
  type PrepareImageResult,
} from '@/features/import/import-image';
import {
  BATCH_POLL_INTERVAL_MS,
  hasBatchProgressed,
  isBatchInProgress,
  isTemporaryFailure,
  isUploadedImageGone,
  maxImagesAtOnce,
  toSaveErrorKind,
  uniqueImages,
  withoutRejected,
} from '@/features/import/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';
import { syncSavedItemToChat } from '@/lib/query/item-cache';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import {
  invalidateItemLimits,
  itemQueries,
  setImageLimit,
  setItemLimit,
} from '@/lib/query/item-queries';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 가져오기 조회 팩토리 · 뮤테이션 훅 — 서버 호출은 import-api.ts, 판단은 utils.ts 에 있다.
// I-3 다시 정리 · I-4 한도는 컬렉션 상세에서도 쓰는 공용 item-queries.ts 가 맡는다. 정리 상태는 컬렉션이 확인한다(`useSyncOrganizedItems`)

export const importQueries = {
  /**
   * I-8 한 번에 담기 진행 상황. 화면에 들어올 때마다 새로 받되, 담은 직후 넣어 둔 값(`useSaveImages`)은 바로 다시 받지 않는다.
   * 정리 중일 때 5초마다 다시 받는 것은 `ImportBatchWatcher` 하나가 맡고, 화면과 배너는 받은 값만 읽는다
   */
  currentBatch: () =>
    queryOptions({
      queryKey: importKeys.currentBatch,
      queryFn: ({ signal }) => getCurrentBatch(signal),
      staleTime: BATCH_POLL_INTERVAL_MS,
    }),
};

/**
 * 한 번에 담은 것의 정리가 더 끝날 때마다 현황과 목록을 다시 받는다 — 정리가 끝난 저장물은 새로고침 없이 보인다(PRD INSIGHT-01).
 * 컬렉션의 정리 확인(`useSyncOrganizedItems`)은 대시보드와 목록에서만 돌아, 담는 중 화면에 있는 동안 끝난 것을 모른다.
 * 처음 받은 값은 견줄 앞 값이 없어 넘긴다 — 같은 때 받은 현황 · 목록에 이미 들어 있다
 * 직접 넣은 값(`manual`)도 본다(C-18 과 다르다) — 담자마자 `useSaveImages` 가 넣은 진행이 다음 응답과 견줄 앞 값이 된다. 거르면 그 사이 끝난 것을 놓친다
 */
export function useSyncBatchProgress() {
  const queryClient = useQueryClient();
  const lastSeenRef = useRef<ImportBatch | null>(null);
  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        if (event.query.queryHash !== hashKey(importKeys.currentBatch)) return;
        const current = queryClient.getQueryData(
          importQueries.currentBatch().queryKey,
        );
        if (current === undefined) return;
        const lastSeen = lastSeenRef.current;
        lastSeenRef.current = current.batch;
        if (!hasBatchProgressed(lastSeen, current.batch)) return;
        void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
        void queryClient.invalidateQueries({
          queryKey: collectionKeys.summary,
        });
      }),
    [queryClient],
  );
}

/**
 * 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다 (useSingleFlightMutation).
 */
export const importMutationKeys = {
  save: ['import', 'save'] as const,
  uploadImage: ['import', 'upload-image'] as const,
  saveImage: ['import', 'save-image'] as const,
  prepareImage: ['import', 'prepare-image'] as const,
  /** 한 번에 담기 — 이미지와 링크를 함께 찾을 때 */
  saveBatch: ['import', 'save-batch'] as const,
  saveImages: ['import', 'save-batch', 'IMAGE'] as const,
  saveLinks: ['import', 'save-batch', 'LINK'] as const,
  confirmBatch: ['import', 'confirm-batch'] as const,
};

/**
 * I-1 링크 저장. 새로 저장하면 현황을 다시 받고(바뀐 현황을 보고 목록도 다시 받는다 — `useSyncOrganizedItems`) 남은 개수를 고친다.
 * 새로 저장하면 채팅에도 알린다(`syncSavedItemToChat`) — 저장물이 0개였으면 인사 문구로 바뀌고 보내기가 켜진다(PRD CHAT-05).
 * 이미 저장한 링크(`alreadySaved`)는 현황을 건드리지 않는다 — 화면이 결과의 `item` 으로 팝업을 띄운다.
 * 실패는 `toSaveErrorKind(error)` 로 화면 상태를 고른다.
 */
export function useSaveItem() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.save,
    mutationFn: saveItem,
    onSuccess: (result) => {
      if (!result.alreadySaved) {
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

/** 담은 것이 보이는 목록을 모두 다시 받는다 */
function syncSavedItems(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: collectionKeys.lists });
  void queryClient.invalidateQueries({ queryKey: collectionKeys.summary });
  void syncSavedItemToChat(queryClient);
}

/** 이미지를 새로 담은 뒤 한도를 고치고, 담은 것이 보이는 목록을 모두 다시 받는다 */
function syncSavedImages(queryClient: QueryClient, imageLimit: ItemDailyLimit) {
  setImageLimit(queryClient, imageLimit);
  syncSavedItems(queryClient);
}

/**
 * 고른 이미지 담기 — 올리기(I-10)가 끝나기를 기다려 담는다(I-11). 이미 실패했거나 올린 지 24시간이 지났으면 다시 올린다.
 * 기다리는 도중에 실패하면 다시 올리지 않고 바로 알린다 — 통신이 멈췄을 때 기다리는 시간이 두 배가 되지 않게 한다.
 * 메모가 있으면 정리 전으로, 없으면 정리가 끝난 채로 담겨 컬렉션 목록과 현황을 다시 받는다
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
      if (result.kind === 'saved')
        syncSavedImages(queryClient, result.imageLimit);
    },
    onError: (error) => {
      if (toSaveErrorKind(error) === 'limitExceeded')
        invalidateItemLimits(queryClient);
    },
  });
}

/** 한 번에 담을 이미지. `files` 는 방금 고른 파일이라 먼저 준비하고, `images` 는 이미 준비해 뺄 것까지 고른 것이다 */
export type SaveImagesInput =
  | { kind: 'files'; files: readonly File[] }
  | { kind: 'images'; images: readonly PreparedImage[] };

/** 준비한 이미지와 그 그림의 주소 */
export interface ImagePreview {
  prepared: PreparedImage;
  previewUrl: string;
}

/** 한 번에 담을 수 있는 장수보다 많이 고른 이미지 — 뺄 것을 골라야 담는다 */
interface OverLimitImages {
  kind: 'overLimit';
  /** 뺄 것을 고를 이미지 — 같은 이미지는 한 장만 보인다. 주소는 `clearBatchSaving` 이 지운다 */
  previews: ImagePreview[];
  /** 담을 수 있는 이미지 전부. 같은 이미지도 들어 있어, 담을 때 중복으로 뺀 장수를 알릴 수 있다 */
  images: PreparedImage[];
  limit: number;
}

/** 여러 장 담기 결과. `overLimit` 는 뺄 것을 골라야 하는 것, `allRejected` 는 모두 담을 수 없는 이미지라 새로 담지 않은 것이다 */
export type SaveImagesResult =
  OverLimitImages | { kind: 'allRejected' } | SaveBatchResult;

/** 한 번에 담기 결과. `allDuplicate` 는 모두 이미 담은 것이라 새로 담지 않은 것이다 */
export type SaveBatchResult =
  | {
      kind: 'started';
      batch: ImportBatch;
      /** 이미 담았거나 서로 같아 뺀 개수 */
      duplicateCount: number;
      /** 담은 종류의 이번 주 한도 */
      limit: ItemDailyLimit;
    }
  | { kind: 'allDuplicate' };

const RETRY_DELAY_MS = 1_000;

/** 하나만 실패해도 모두 담기지 않아, 잠깐의 실패는 한 번 더 보낸다 */
async function retryOnce<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (error) {
    if (!isTemporaryFailure(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return send();
  }
}

/** 지금 한 번에 담을 수 있는 이미지 장수 — 한도를 아직 받지 못했으면 null */
export function readMaxImagesAtOnce(queryClient: QueryClient) {
  const limits = queryClient.getQueryData(itemQueries.limits().queryKey);
  return limits === undefined ? null : maxImagesAtOnce(limits);
}

/**
 * 고른 파일을 준비한다. 함께 펼치면 휴대폰 메모리가 모자랄 수 있어 한 장씩 한다.
 * 몇 장을 준비했는지 어느 화면에서나 보이게 한 장을 뮤테이션 하나로 돌려 캐시에서 센다(C-27).
 * 담을 수 없는 이미지는 빼지만, 파일과 상관없는 실패(HEIC 디코더를 받지 못함 등)는 던져 하나도 담지 않는다
 */
async function prepareFiles(
  queryClient: QueryClient,
  files: readonly File[],
): Promise<PrepareImageResult[]> {
  const results: PrepareImageResult[] = [];
  for (const file of files)
    results.push(
      await queryClient
        .getMutationCache()
        .build(queryClient, {
          mutationKey: importMutationKeys.prepareImage,
          mutationFn: (picked: File) => prepareImage(picked),
          gcTime: Infinity,
        })
        .execute(file),
    );
  return results;
}

/** 고른 파일을 준비해 담는다. 한 번에 담을 수 있는 장수를 넘으면 담지 않고 뺄 것을 고르게 돌려준다(PRD IMPORT-09) */
async function prepareAndSaveImages(
  queryClient: QueryClient,
  files: readonly File[],
): Promise<SaveImagesResult> {
  const { images } = withoutRejected(await prepareFiles(queryClient, files));
  if (images.length === 0) return { kind: 'allRejected' };
  const max = readMaxImagesAtOnce(queryClient);
  // 같은 이미지는 한 장만 담겨 장수에서도 한 번만 센다
  const distinct = uniqueImages(images);
  // 준비하는 사이 다른 기기에서 다 썼으면(0) 뺄 것이 없다 — 서버가 거절해 담지 못했다고 알린다
  if (max !== null && max > 0 && distinct.length > max)
    return {
      kind: 'overLimit',
      previews: distinct.map((prepared) => ({
        prepared,
        previewUrl: URL.createObjectURL(prepared.image),
      })),
      images,
      limit: max,
    };
  return uploadAndSaveImages(images);
}

/** 모두 올린 뒤 한 번에 담는다 — 올리다 실패하면 던져 하나도 담지 않는다(PRD IMPORT-09) */
async function uploadAndSaveImages(
  images: readonly PreparedImage[],
): Promise<SaveBatchResult> {
  const imageIds: string[] = [];
  // 스펙 I-10 "여러 장은 한 장씩 올린다" — 동시에 많이 올리면 서버가 503 으로 거절한다
  for (const image of uniqueImages(images)) {
    const uploaded = await retryOnce(() => uploadImage(image));
    if (!uploaded.alreadySaved) imageIds.push(uploaded.imageId);
  }
  if (imageIds.length === 0) return { kind: 'allDuplicate' };

  const requestId = crypto.randomUUID();
  const { batch, duplicateCount, limit } = await retryOnce(() =>
    createImageBatch({ requestId, imageIds }),
  );
  if (batch === null) return { kind: 'allDuplicate' };
  return {
    kind: 'started',
    batch,
    // 올릴 때 이미 담은 것으로 나온 이미지는 I-7 에 보내지 않아 서버가 세지 않는다
    duplicateCount: images.length - imageIds.length + duplicateCount,
    limit,
  };
}

export interface SaveLinksInput {
  /** 화면에 보일 순서대로. 고르기 화면이 중복과 담을 수 없는 링크를 이미 뺐다 */
  urls: readonly string[];
  source: LinkBatchSource;
}

async function saveLinkBatch({
  urls,
  source,
}: SaveLinksInput): Promise<SaveBatchResult> {
  const requestId = crypto.randomUUID();
  const { batch, duplicateCount, limit } = await retryOnce(() =>
    createLinkBatch({ requestId, urls, source }),
  );
  return batch === null
    ? { kind: 'allDuplicate' }
    : { kind: 'started', batch, duplicateCount, limit };
}

/** 끝난 한 번에 담기의 결과를 지운다 — 새로 담기 시작했거나, 안내를 봤거나, 다른 담기를 보러 갈 때 */
export function clearBatchSaving(queryClient: QueryClient) {
  const cache = queryClient.getMutationCache();
  const ended = findBatchSavings(queryClient).filter(
    ({ state }) => state.status !== 'pending',
  );
  for (const mutation of ended) {
    const { data } = mutation.state;
    if (data !== undefined && data.kind === 'overLimit')
      for (const { previewUrl } of data.previews)
        URL.revokeObjectURL(previewUrl);
    cache.remove(mutation);
  }
  // 새로 담기 시작했으면 그 준비를 세는 중이다
  if (!isSavingImages(queryClient)) clearPreparedImages(queryClient);
}

/** 준비를 마친 기록을 지운다 — 새로 담을 때 앞에서 준비한 것까지 세지 않게 한다 */
function clearPreparedImages(queryClient: QueryClient) {
  const cache = queryClient.getMutationCache();
  for (const mutation of cache.findAll({
    mutationKey: importMutationKeys.prepareImage,
  }))
    cache.remove(mutation);
}

/** 이 기기의 한 번에 담기 — 진행 중인 것과 끝난 것 모두 */
function findBatchSavings(queryClient: QueryClient) {
  return (
    queryClient
      .getMutationCache()
      .findAll({ mutationKey: importMutationKeys.saveBatch })
      // 단언: 이 키는 useSaveBatch 만 쓴다 — 뮤테이션 캐시는 변수 · 결과의 타입을 모른다
      .map((mutation) => mutation as Mutation<SaveImagesResult, Error>)
  );
}

/** 이 기기에서 여러 장을 준비하거나 올리는 중인지 */
function isSavingImages(queryClient: QueryClient) {
  return (
    queryClient.isMutating({ mutationKey: importMutationKeys.saveImages }) > 0
  );
}

/**
 * 화면을 떠나면 끝난 한 번에 담기의 결과를 지운다 — 이미 본 실패를 컬렉션 배너가 다시 알리지 않는다.
 * 버튼 · 기기 뒤로 가기 어느 쪽으로 떠나도 지우려고 정리 함수에서 한다.
 * 엄격 모드는 효과를 껐다 바로 다시 켜므로 한 박자 미루고, 다시 켜지면 취소한다
 */
export function useClearBatchSavingOnLeave() {
  const queryClient = useQueryClient();
  const clearTimerRef = useRef<number | undefined>(undefined);
  // ⚠️ C-18 예외: 기기 뒤로 가기로 떠나는 것은 받을 핸들러가 없다. 끝난 결과만 지워 두 번 돌아도 결과가 같다
  useEffect(() => {
    window.clearTimeout(clearTimerRef.current);
    return () => {
      clearTimerRef.current = window.setTimeout(() =>
        clearBatchSaving(queryClient),
      );
    };
  }, [queryClient]);
}

/**
 * 한 번에 담기의 결과를 봤다고 알린다(I-9) — 완료 배너가 없어진다.
 * 담기를 통째로 받아, 부른 화면이 I-8 이 비워진 뒤에도 보던 결과(`variables`)를 이어 그린다.
 * 실패는 알리지 않는다 — 결과는 이미 보고 있고, 배너가 남아 다시 누르면 또 보낸다(C-25)
 */
export function useConfirmBatch() {
  const queryClient = useQueryClient();
  return useSingleFlightMutation({
    mutationKey: importMutationKeys.confirmBatch,
    mutationFn: ({ batchId }: ImportBatch) => confirmBatch(batchId),
    onSuccess: async (_result, { batchId }) => {
      // 받는 중이던 진행 상황은 확인하기 전 값일 수 있다
      await queryClient.cancelQueries({ queryKey: importKeys.currentBatch });
      queryClient.setQueryData(
        importQueries.currentBatch().queryKey,
        (current) =>
          current !== undefined &&
          current.batch !== null &&
          current.batch.batchId === batchId
            ? { batch: null }
            : current,
      );
    },
  });
}

/**
 * 한 번에 담기의 공통 — 이미지와 링크가 보내는 것만 다르고 진행 · 결과를 같은 화면과 배너가 그린다.
 * 다른 화면에 있는 동안 끝나도 결과를 알 수 있게 뮤테이션 캐시에서 지우지 않는다(`gcTime`). 다시 담으면 앞 결과를 지운다
 */
function useSaveBatch<TInput>(
  mutationKey: readonly string[],
  mutationFn: (input: TInput) => Promise<SaveImagesResult>,
) {
  const queryClient = useQueryClient();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  return useSingleFlightMutation({
    mutationKey,
    mutationFn,
    gcTime: Infinity,
    onMutate: () => {
      clearBatchSaving(queryClient);
      clearPreparedImages(queryClient);
    },
    onSuccess: async (result) => {
      if (result.kind !== 'started') return;
      // 받는 중이던 진행 상황은 담기 전 값일 수 있다 — 취소가 끝난 뒤에 넣어야 되돌려지지 않는다
      await queryClient.cancelQueries({ queryKey: importKeys.currentBatch });
      queryClient.setQueryData(importQueries.currentBatch().queryKey, {
        batch: result.batch,
      });
      if (result.batch.type === 'IMAGE')
        setImageLimit(queryClient, result.limit);
      else setItemLimit(queryClient, 'save', result.limit);
      syncSavedItems(queryClient);
    },
    onError: (error) => {
      // 담는 사이 다른 화면으로 갔을 수 있어 화면이 아니라 여기서 부른다
      refetchMeOnConsentBlock(error);
      if (toSaveErrorKind(error) === 'limitExceeded')
        invalidateItemLimits(queryClient);
      // 다른 기기에서 담는 중인 것을 몰랐다 — 다시 받아 배너를 보이고, 끝날 때까지 또 담지 못하게 한다
      if (isBatchInProgress(error))
        void queryClient.invalidateQueries({
          queryKey: importKeys.currentBatch,
        });
    },
  });
}

/**
 * 고른 이미지 여러 장을 한 번에 담는다 — 모두 준비하고, 올리기(I-10)를 모두 마친 뒤 담기(I-7).
 * 준비도 여기서 해 화면을 떠나도 이어진다(디자인 답변 "컬렉션으로 이동해도 계속 담아요")
 */
export function useSaveImages() {
  const queryClient = useQueryClient();
  return useSaveBatch(
    importMutationKeys.saveImages,
    (input: SaveImagesInput) =>
      input.kind === 'files'
        ? prepareAndSaveImages(queryClient, input.files)
        : uploadAndSaveImages(input.images),
  );
}

/** 파일에서 찾아 고른 링크를 한 번에 담는다(I-7, IMPORT-08). 보내다 끊기면 하나도 담기지 않는다 */
export function useSaveLinks() {
  return useSaveBatch(importMutationKeys.saveLinks, saveLinkBatch);
}

/** 이 기기에서 한 번에 담기가 어디까지 왔는지. `started` 뒤의 진행은 서버(I-8)가 안다 */
type BatchSavingStep =
  | { kind: 'preparing'; preparedCount: number; totalCount: number }
  | {
      kind: 'uploading';
      type: ImportBatch['type'];
      /** 담을 개수 — 이미 담은 이미지는 다 올려야 알 수 있어, 고른 것 중 겹친 것만 뺀 수다 */
      count: number;
      duplicateCount: number;
    }
  | OverLimitImages
  | {
      kind: 'failed';
      type: ImportBatch['type'];
      /** 담지 못한 개수 — 이미지는 준비를 마쳤으면 담을 수 없는 것과 겹친 것을 뺀 수다 */
      count: number;
    }
  | { kind: 'allRejected'; count: number }
  | { kind: 'allDuplicate'; type: ImportBatch['type'] }
  | { kind: 'started'; batchId: number; duplicateCount: number };

export type BatchSaving = BatchSavingStep & {
  /** 담기를 시작한 시각 — 어느 담기의 일을 이미 알렸는지 가린다 */
  submittedAt: number;
  /** 준비하며 담을 수 없어 뺀 장수. 준비가 끝나기 전과 링크는 0 */
  rejectedCount: number;
};

/** 담기로 보낸 것의 종류와 개수 */
interface PickedCounts {
  type: ImportBatch['type'];
  count: number;
  duplicateCount: number;
}

function imageCounts(images: readonly PreparedImage[]): PickedCounts {
  const count = uniqueImages(images).length;
  return { type: 'IMAGE', count, duplicateCount: images.length - count };
}

/** 담을 것이 정해진 뒤의 단계 */
function toSavingStep(
  { status, data }: MutationState<SaveImagesResult>,
  picked: PickedCounts,
  pickedCount: number,
): BatchSavingStep {
  const { type, count } = picked;
  if (data !== undefined)
    switch (data.kind) {
      case 'started':
        return {
          kind: 'started',
          batchId: data.batch.batchId,
          duplicateCount: data.duplicateCount,
        };
      case 'allDuplicate':
        return { kind: 'allDuplicate', type };
      case 'allRejected':
        return { kind: 'allRejected', count: pickedCount };
      case 'overLimit':
        return data;
    }
  if (status === 'error') return { kind: 'failed', type, count };
  return { kind: 'uploading', ...picked };
}

type SaveBatchInput = SaveImagesInput | SaveLinksInput;

function toBatchSaving(
  state: MutationState<SaveImagesResult, Error, SaveBatchInput>,
  prepared: readonly PrepareImageResult[],
): BatchSaving | null {
  const { status, submittedAt, variables } = state;
  if (variables === undefined) return null;
  // 링크는 고르기 화면이 겹친 것을 빼고 보인 개수 그대로다
  if ('urls' in variables) {
    const count = variables.urls.length;
    return {
      ...toSavingStep(state, { type: 'LINK', count, duplicateCount: 0 }, count),
      submittedAt,
      rejectedCount: 0,
    };
  }
  if (variables.kind === 'images') {
    const { images } = variables;
    return {
      ...toSavingStep(state, imageCounts(images), images.length),
      submittedAt,
      rejectedCount: 0,
    };
  }
  const totalCount = variables.files.length;
  if (prepared.length < totalCount)
    return {
      ...(status === 'error'
        ? { kind: 'failed', type: 'IMAGE', count: totalCount }
        : { kind: 'preparing', preparedCount: prepared.length, totalCount }),
      submittedAt,
      rejectedCount: 0,
    };
  const { images, rejectedCount } = withoutRejected(prepared);
  return {
    ...toSavingStep(state, imageCounts(images), totalCount),
    submittedAt,
    rejectedCount,
  };
}

/** 마지막 한 번에 담기의 상태. 이 문서에서 담은 적이 없으면 null — 담는 중 화면과 배너가 같이 읽는다(C-27) */
export function useBatchSaving(): BatchSaving | null {
  // 앞 담기의 것은 새로 담을 때 지워, 지금 담기에서 준비한 것만 있다
  const prepared = useMutationState({
    filters: {
      mutationKey: importMutationKeys.prepareImage,
      status: 'success',
    },
    // 단언: 이 키는 prepareFiles 만 쓴다 — 뮤테이션 캐시는 결과의 타입을 모른다
    select: ({ state }) => state.data as PrepareImageResult,
  });
  const latest = useMutationState({
    filters: { mutationKey: importMutationKeys.saveBatch },
    // 단언: 이 키는 useSaveBatch 만 쓴다 — 뮤테이션 캐시는 변수 · 결과의 타입을 모른다
    select: ({ state }) =>
      state as MutationState<SaveImagesResult, Error, SaveBatchInput>,
  }).at(-1);
  return latest === undefined ? null : toBatchSaving(latest, prepared);
}

/**
 * 한 번에 담는 중인 것의 종류 — 준비하거나 보내는 중, 뺄 이미지를 고르는 중이거나 서버가 정리 중이다. 없으면 null.
 * 이때는 또 한 번에 담을 수 없다(PRD 담기 메뉴)
 */
export function savingBatchType(
  queryClient: QueryClient,
): ImportBatch['type'] | null {
  if (isSavingImages(queryClient)) return 'IMAGE';
  if (queryClient.isMutating({ mutationKey: importMutationKeys.saveLinks }) > 0)
    return 'LINK';
  // 뺄 것을 고르기를 기다리는 담기도 아직 끝나지 않았다
  if (
    findBatchSavings(queryClient).some(
      ({ state: { data } }) => data !== undefined && data.kind === 'overLimit',
    )
  )
    return 'IMAGE';
  const current = queryClient.getQueryData(
    importQueries.currentBatch().queryKey,
  );
  return current !== undefined &&
    current.batch !== null &&
    current.batch.status === 'PROCESSING'
    ? current.batch.type
    : null;
}
