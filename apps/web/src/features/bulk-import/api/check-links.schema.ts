import { z } from 'zod';

// I-6 `POST /api/v1/import/links/check` — 고르기 전에 이미 담은 링크 확인
export const linkCheckSchema = z.object({
  /** 요청에 적은 순서 (0부터) */
  index: z.number().int(),
  /** `DUPLICATED` 는 요청 안에서 앞 링크와 같다는 뜻이라, 필터로 앞 링크가 빠지면 맞지 않는다 — 중복은 `linkKey` 로 다시 센다 */
  status: z.enum(['NEW', 'ALREADY_SAVED', 'DUPLICATED', 'INVALID']),
  /** 같은 링크끼리 같은 값. 나눠 보낸 요청에서도 같다. `INVALID` 는 null */
  linkKey: z.string().nullable(),
});

export const checkLinksSchema = z.object({
  results: z.array(linkCheckSchema),
});

export type CheckLinksResult = z.infer<typeof checkLinksSchema>;
