import {
  getImportLimitsSchema,
  type ImportLimits,
} from '@/features/share/api/get-import-limits.schema';
import {
  type MyInfo,
  myInfoSchema,
} from '@/features/share/api/get-my-info.schema';
import {
  type SaveItemResult,
  saveItemSchema,
} from '@/features/share/api/save-item.schema';
import { authorizedRequest } from '@/lib/app-session/app-session';

// 공유 확장이 부르는 서버 API — 모두 앱 세션으로 부른다(웹 세션은 확장에서 쓸 수 없다)
// 서버 `be/api-import.md` I-1 · I-4, `be/api-auth.md` A-5
export const SHARE_API = {
  save: '/items',
  limits: '/import/limits',
  me: '/members/me',
} as const;

export interface SaveItemInput {
  /** 공유받은 링크 또는 링크가 섞인 글 — 서버가 첫 링크를 뽑는다(I-1) */
  url: string;
  /** 비었거나 공백만이면 서버가 메모 없음으로 저장한다 */
  memo: string;
}

/** I-1 링크 저장. 새로 저장하면 201, 이미 저장한 링크면 200 + `alreadySaved` */
export function saveItem(input: SaveItemInput): Promise<SaveItemResult> {
  return authorizedRequest('POST', SHARE_API.save, saveItemSchema, input);
}

/** I-4 오늘 남은 한도 — 시트를 열 때 불러 다 썼으면 입력을 끈다(서버 문서 6절 1번) */
export function getImportLimits(): Promise<ImportLimits> {
  return authorizedRequest('GET', SHARE_API.limits, getImportLimitsSchema);
}

/** A-5 내 정보 — 가입이 남았는지 · 외부 AI 전송 동의를 철회했는지 */
export function getMyInfo(): Promise<MyInfo> {
  return authorizedRequest('GET', SHARE_API.me, myInfoSchema);
}
