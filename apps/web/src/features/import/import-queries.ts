import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { UploadImageResult } from '@/features/import/api/upload-image.schema';
import { saveImage, saveItem, uploadImage } from '@/features/import/import-api';
import type { PreparedImage } from '@/features/import/import-image';
import { isUploadedImageGone, toSaveErrorKind } from '@/features/import/utils';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';
import { syncSavedItemToChat } from '@/lib/query/item-cache';
import { collectionKeys } from '@/lib/query/item-cache-keys';
import {
  invalidateItemLimits,
  setImageLimit,
  setItemLimit,
} from '@/lib/query/item-queries';
import { useSingleFlightMutation } from '@/lib/query/useSingleFlightMutation';

// 담기 뮤테이션 훅 — 서버 호출은 import-api.ts, 판단은 utils.ts 에 있다.
// I-3 다시 정리 · I-4 한도는 컬렉션 상세에서도 쓰는 공용 item-queries.ts 가 맡는다. 정리 상태는 컬렉션이 확인한다(`useSyncOrganizedItems`)

/**
 * 뮤테이션 키 — 진행 중인 같은 요청을 찾아 연타를 거른다 (useSingleFlightMutation).
 */
export const importMutationKeys = {
  save: ['import', 'save'] as const,
  uploadImage: ['import', 'upload-image'] as const,
  saveImage: ['import', 'save-image'] as const,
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
      if (result.kind !== 'saved') return;
      setImageLimit(queryClient, result.imageLimit);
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
