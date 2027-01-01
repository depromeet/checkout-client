import {
  type CheckLinksResult,
  checkLinksSchema,
} from '@/features/bulk-import/api/check-links.schema';
import { api } from '@/lib/api/client';

// 한 번에 가져오기가 부르는 서버 API (`be/api-import.md` I-6)
export const BULK_IMPORT_API = {
  checkLinks: '/import/links/check',
} as const;

/** I-6 한 번에 확인할 수 있는 링크 수 — 넘으면 나눠 보낸다 */
export const CHECK_LINKS_MAX = 1_000;

/** I-6 이미 담은 링크 확인. 링크 주소만 보낸다 — 대화 내용 · 글 · 보낸 사람은 보내지 않는다 (PRD IMPORT-08) */
export function checkLinks(
  urls: readonly string[],
  signal: AbortSignal,
): Promise<CheckLinksResult> {
  return api.post(BULK_IMPORT_API.checkLinks, checkLinksSchema, {
    body: { urls },
    signal,
  });
}
