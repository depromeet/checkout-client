import { confirmBatchResponseSchema } from '@/features/import/api/confirm-batch.schema';
import {
  createImportBatchSchema,
  type CreateImportBatchResult,
} from '@/features/import/api/create-import-batch.schema';
import {
  type CurrentImportBatch,
  getCurrentBatchSchema,
} from '@/features/import/api/get-current-batch.schema';
import {
  saveImageSchema,
  type SaveImageResult,
} from '@/features/import/api/save-image.schema';
import {
  saveItemSchema,
  type SaveItemResult,
} from '@/features/import/api/save-item.schema';
import {
  uploadImageSchema,
  type UploadImageResult,
} from '@/features/import/api/upload-image.schema';
import type { PreparedImage } from '@/features/import/import-image';
import { api } from '@/lib/api/client';

// 가져오기가 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 캐시 · 다시 부르기는 조회 팩토리 · 뮤테이션 훅(import-queries.ts)이, 판단 · 캐시 바꾸기 계산은 utils.ts 가 한다.

// 서버 `be/api-import.md` I-1 · I-7 · I-8 · I-10 · I-11
export const IMPORT_API = {
  save: '/items',
  batches: '/import/batches',
  currentBatch: '/import/batches/current',
  confirmBatch: (batchId: number) => `/import/batches/${batchId}/confirm`,
  uploadImage: '/import/images',
  saveImage: '/items/images',
} as const;

export interface SaveItemInput {
  url: string;
  /** 비었거나 공백만이면 서버가 메모 없음으로 저장한다 */
  memo: string;
}

/** I-1 링크 저장. 새로 저장하면 201, 이미 저장한 링크면 200 + `alreadySaved` */
export function saveItem(input: SaveItemInput): Promise<SaveItemResult> {
  return api.post(IMPORT_API.save, saveItemSchema, { body: input });
}

/** 이미지는 최대 10MB 라 기본 시간(10초)으로는 느린 통신에서 끊긴다 */
const UPLOAD_TIMEOUT_MS = 60_000;

/** I-10 이미지 올리기. 올리면 201, 이미 담은 이미지면 200 + `alreadySaved`. 도중에 그만둘 수 있으면 `signal` 을 넘긴다 */
export function uploadImage(
  { image, originalHash }: PreparedImage,
  signal?: AbortSignal,
): Promise<UploadImageResult> {
  const body = new FormData();
  body.append('file', image);
  body.append('originalHash', originalHash);
  return api.post(IMPORT_API.uploadImage, uploadImageSchema, {
    body,
    signal,
    timeoutMs: UPLOAD_TIMEOUT_MS,
  });
}

interface SaveImageInput {
  imageId: string;
  /** 비었거나 공백만이면 서버가 메모 없음으로 저장한다 */
  memo: string;
}

/** I-11 이미지 한 장 담기. 새로 담으면 201, 이미 담은 이미지면 200 + `alreadySaved` */
export function saveImage(input: SaveImageInput): Promise<SaveImageResult> {
  return api.post(IMPORT_API.saveImage, saveImageSchema, { body: input });
}

interface CreateImageBatchInput {
  /** 응답을 받지 못해 다시 보낼 때 같은 값을 쓴다 — 두 번 담기지 않는다 */
  requestId: string;
  /** 화면에 보일 순서대로 */
  imageIds: string[];
}

/** I-7 올린 이미지를 한 번에 담기 */
export function createImageBatch(
  input: CreateImageBatchInput,
): Promise<CreateImportBatchResult> {
  return api.post(IMPORT_API.batches, createImportBatchSchema, {
    body: { ...input, type: 'IMAGE' },
  });
}

/** 링크를 찾은 곳 (I-7 `source`) — 서버는 지표에만 쓴다 */
export type LinkBatchSource = 'KAKAO_TALK' | 'NOTION' | 'BROWSER_BOOKMARK';

interface CreateLinkBatchInput {
  /** 응답을 받지 못해 다시 보낼 때 같은 값을 쓴다 — 두 번 담기지 않는다 */
  requestId: string;
  /** 화면에 보일 순서대로 */
  urls: readonly string[];
  source: LinkBatchSource;
}

/** I-7 고른 링크를 한 번에 담기 */
export function createLinkBatch({
  requestId,
  urls,
  source,
}: CreateLinkBatchInput): Promise<CreateImportBatchResult> {
  return api.post(IMPORT_API.batches, createImportBatchSchema, {
    body: {
      requestId,
      type: 'LINK',
      links: urls.map((url) => ({ url })),
      source,
    },
  });
}

/** I-8 가장 최근에 한 번에 담은 것의 진행 상황 — 다른 기기에서 담은 것도 준다 */
export function getCurrentBatch(
  signal: AbortSignal,
): Promise<CurrentImportBatch> {
  return api.get(IMPORT_API.currentBatch, getCurrentBatchSchema, { signal });
}

/** I-9 한 번에 담기 결과 확인 (204). 그 뒤 I-8 이 주지 않아 완료 배너가 없어진다. 이미 확인했어도 204 다 */
export function confirmBatch(batchId: number): Promise<null> {
  return api.post(IMPORT_API.confirmBatch(batchId), confirmBatchResponseSchema);
}
