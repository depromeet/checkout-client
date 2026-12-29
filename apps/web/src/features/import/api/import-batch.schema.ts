import { z } from 'zod';

// 한 번에 담기 — I-7 응답과 I-8 진행 상황이 같은 모양을 준다
export const importBatchSchema = z.object({
  batchId: z.number().int(),
  type: z.enum(['LINK', 'IMAGE']),
  /** DONE 은 모두 끝난 것 — 자동으로 한 번 더 정리하는 것은 기다리지 않는다 */
  status: z.enum(['PROCESSING', 'DONE']),
  /** 담은 개수 — 이미 담은 것과 겹치는 것은 뺀 수 */
  totalCount: z.number().int(),
  /** 정리가 끝난 개수. 끝난 비율은 finishedCount / totalCount */
  finishedCount: z.number().int(),
  /** 지금 정리 실패인 개수 — 저장하지 못한 개수가 아니라 완료 배너에 쓰지 않는다 */
  failedCount: z.number().int(),
  /** 이번에 담은 것 중 지금 확인이 필요한 정보 수 */
  attentionCount: z.number().int(),
  createdAt: z.iso.datetime(),
});

export type ImportBatch = z.infer<typeof importBatchSchema>;
