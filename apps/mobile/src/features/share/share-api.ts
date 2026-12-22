import { agreeTermsSchema } from '@/features/share/api/agree-terms.schema';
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
import {
  blockedReasonOf,
  type ConsentResult,
  type SaveFailureKind,
  toSaveErrorKind,
} from '@/features/share/utils';
import { ApiError } from '@/lib/api/api-error';
import { authorizedRequest } from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

// 공유 확장이 부르는 서버 API — 모두 앱 세션으로 부른다(웹 세션은 확장에서 쓸 수 없다)
// 서버 `be/api-import.md` I-1 · I-4, `be/api-auth.md` A-4 · A-5
export const SHARE_API = {
  save: '/items',
  limits: '/import/limits',
  me: '/members/me',
  agree: '/members/me/terms-agreements',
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

/** 저장 403만으로는 철회를 알 수 없다. 재조회 실패나 이미 동의한 경우에는 기존 폼에서 다시 시도한다. */
export async function resolveSaveFailure(
  error: unknown,
): Promise<SaveFailureKind> {
  const kind = toSaveErrorKind(error);
  if (kind !== 'agreementRequired') return kind;
  try {
    return blockedReasonOf(await getMyInfo()) ?? 'unknown';
  } catch (cause) {
    return cause instanceof AppSessionEndedError ? 'signedOut' : 'unknown';
  }
}

/** COMMON-03 — 사용자가 동의한 항목만 A-4에 보내고 A-5로 확인한다. 링크 저장은 부르는 쪽(`useShareFlow`)이 잇는다. */
export async function agreeToAiTransfer(): Promise<ConsentResult> {
  try {
    await authorizedRequest('POST', SHARE_API.agree, agreeTermsSchema, {
      termsTypes: ['AI_TRANSFER'],
    });
    const reason = blockedReasonOf(await getMyInfo());
    if (reason === 'signupRequired') return reason;
    return reason === null ? 'agreed' : 'failed';
  } catch (error) {
    if (error instanceof AppSessionEndedError) return 'signedOut';
    if (
      error instanceof ApiError &&
      error.code === 'AUTH_REQUIRED_TERMS_NOT_AGREED'
    )
      return 'signupRequired';
    return 'failed';
  }
}
