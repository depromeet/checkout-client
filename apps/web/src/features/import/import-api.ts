import {
  getImportItemsSchema,
  type ImportFilter,
  type ImportItemsPage,
} from '@/features/import/api/get-import-items.schema';
import {
  getImportLimitsSchema,
  type ImportLimits,
} from '@/features/import/api/get-import-limits.schema';
import {
  getImportStatusSchema,
  type ImportStatus,
} from '@/features/import/api/get-import-status.schema';
import {
  retryItemSchema,
  type RetryItemResult,
} from '@/features/import/api/retry-item.schema';
import {
  saveItemSchema,
  type SaveItemResult,
} from '@/features/import/api/save-item.schema';
import { api } from '@/lib/api/client';

// 가져오기가 부르는 서버 API — 주소를 정하고 부른 뒤 응답 스키마로 검사한 값을 돌려준다.
// 캐시 · 다시 부르기는 조회 팩토리 · 뮤테이션 훅(import-queries.ts)이, 판단 · 캐시 바꾸기 계산은 utils.ts 가 한다.

// 서버 `be/api-import.md` I-1 ~ I-5
export const IMPORT_API = {
  save: '/items',
  retry: (itemId: number) => `/items/${itemId}/retry`,
  items: '/import/items',
  limits: '/import/limits',
  status: '/import/items/status',
} as const;

/** 정리 상태 목록을 한 번에 받을 수 — 서버 기본값과 같다 (1~50) */
export const IMPORT_PAGE_SIZE = 20;

interface GetImportItemsParams {
  filter: ImportFilter;
  /** 다음 쪽 커서. 첫 쪽은 null */
  cursor: string | null;
  signal: AbortSignal;
}

/** I-2 정리 상태 목록. 최근 저장순 */
export function getImportItems({
  filter,
  cursor,
  signal,
}: GetImportItemsParams): Promise<ImportItemsPage> {
  return api.get(IMPORT_API.items, getImportItemsSchema, {
    query: { filter, cursor, size: IMPORT_PAGE_SIZE },
    signal,
  });
}

/** I-4 오늘 남은 한도 */
export function getImportLimits(signal: AbortSignal): Promise<ImportLimits> {
  return api.get(IMPORT_API.limits, getImportLimitsSchema, { signal });
}

/** I-5 정리 상태 확인. 스펙은 ID 를 쉼표로 잇는다 (예: 41,42,43) */
export function getImportStatus(
  itemIds: readonly number[],
  signal: AbortSignal,
): Promise<ImportStatus> {
  return api.get(IMPORT_API.status, getImportStatusSchema, {
    query: { ids: itemIds.join(',') },
    signal,
  });
}

export interface SaveItemInput {
  url: string;
  /** 비었거나 공백만이면 서버가 메모 없음으로 저장한다 */
  memo: string;
}

/** I-1 링크 저장. 새로 저장하면 201, 이미 저장한 링크면 200 + `alreadySaved` */
export function saveItem(input: SaveItemInput): Promise<SaveItemResult> {
  return api.post(IMPORT_API.save, saveItemSchema, { body: input });
}

/** I-3 다시 정리하기. 서버는 아직 501 이다 */
export function retryItem(itemId: number): Promise<RetryItemResult> {
  return api.post(IMPORT_API.retry(itemId), retryItemSchema);
}
