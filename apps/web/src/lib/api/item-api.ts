import { api } from '@/lib/api/client';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { retryItemSchema } from '@/lib/api/retry-item.schema';

const ITEM_API = {
  limits: '/import/limits',
  retry: (itemId: number) => `/items/${itemId}/retry`,
} as const;

/** I-4 오늘 남은 한도 */
export function getImportLimits(signal: AbortSignal) {
  return api.get(ITEM_API.limits, getImportLimitsSchema, { signal });
}

/** I-3 다시 정리하기 */
export function retryItem(itemId: number) {
  return api.post(ITEM_API.retry(itemId), retryItemSchema);
}
