import { z } from 'zod';

import { itemCardSchema } from '@/lib/api/collection-item.schema';
import { processStatusSchema } from '@/lib/api/get-item.schema';

// S-12 `GET /api/v1/items/status?ids=` — 정리 상태 확인. 저장물 카드에 정리 상태를 더해 준다
// 지운 저장물 · 다른 회원의 저장물 · 없는 ID 는 404 없이 목록에서 빠진다
export const getItemStatusesSchema = z.object({
  items: z.array(itemCardSchema.extend({ processStatus: processStatusSchema })),
  /** 확인이 필요한 정보 수 */
  attentionCount: z.number().int(),
});

export type ItemStatuses = z.infer<typeof getItemStatusesSchema>;
