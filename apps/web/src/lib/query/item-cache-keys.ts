import type { AttentionGroup } from '@/lib/api/get-attention-items.schema';
import type { ImportFilter } from '@/lib/api/get-import-items.schema';
import type { ItemFilter, ListConditions } from '@/lib/api/get-items.schema';

const COLLECTION_KEY = ['collection'] as const;
const COLLECTION_LISTS_KEY = [...COLLECTION_KEY, 'items'] as const;
const COLLECTION_ATTENTIONS_KEY = [...COLLECTION_KEY, 'attention'] as const;
const COLLECTION_DETAILS_KEY = [...COLLECTION_KEY, 'item'] as const;
const IMPORT_KEY = ['import'] as const;
const CHAT_KEY = ['chat'] as const;

/** 기능별 조회와 공용 캐시 갱신이 같은 키를 쓴다 */
export const collectionKeys = {
  all: COLLECTION_KEY,
  lists: COLLECTION_LISTS_KEY,
  /** 조건 일부만 적은 키는 그 조건을 가진 목록 모두와 맞는다 — 조건 없이 부르면 그 `filter` 의 목록 전부다 */
  list: (filter: ItemFilter, conditions: ListConditions = {}) =>
    [...COLLECTION_LISTS_KEY, filter, conditions] as const,
  summary: [...COLLECTION_KEY, 'summary'] as const,
  /** 확인이 필요한 정보 두 묶음 — 하나만은 `attention` */
  attentions: COLLECTION_ATTENTIONS_KEY,
  attention: (group: AttentionGroup) =>
    [...COLLECTION_ATTENTIONS_KEY, group] as const,
  /** 저장물 상세 전부 — 하나만은 `detail` */
  details: COLLECTION_DETAILS_KEY,
  detail: (itemId: number) => [...COLLECTION_DETAILS_KEY, itemId] as const,
};

export const importKeys = {
  all: IMPORT_KEY,
  items: (filter: ImportFilter) => [...IMPORT_KEY, 'items', filter] as const,
  limits: [...IMPORT_KEY, 'limits'] as const,
};

export const chatKeys = {
  all: CHAT_KEY,
  current: [...CHAT_KEY, 'current'] as const,
};
