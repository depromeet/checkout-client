import type { InitialProps } from 'expo-share-extension';

import type { DailyLimit } from '@/features/share/api/daily-limit.schema';
import type { MyInfo } from '@/features/share/api/get-my-info.schema';
import type {
  SavedCard,
  SaveItemResult,
} from '@/features/share/api/save-item.schema';
import { ApiError } from '@/lib/api/api-error';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

// 공유 시트의 흐름 — 화면 없이 상태와 이동만 정한다. 화면(`components/`)은 상태를 그리기만 하고, 문구는 `share-messages.ts` 가 붙인다.
// 시안이 바뀌어도(배치 · 문구 · 메모를 받을지 바로 저장할지) 이 파일은 그대로 두는 것이 목표다 —
// 메모를 받지 않고 바로 저장하게 되면 화면이 열리자마자 `save('')` 를 부르면 된다.

// ── 공유받은 내용 ──────────────────────────────────────────

/** 링크로 보는 것 — `http://` · `https://` 로 시작하는 주소(대소문자 무관). 서버 `SaveInput` · 웹 담기 영역과 같다(스펙 I-1) */
const URL_PATTERN = /https?:\/\/\S+/i;
const HOST_PATTERN = /^https?:\/\/([^/?#\s]+)/i;

export interface SharedLink {
  /** I-1 `url` 로 보낼 값 — 공유받은 주소, 없으면 공유받은 글 통째(서버가 첫 링크를 뽑는다) */
  value: string;
  /** 보여 줄 링크 — `value` 에서 서버와 같은 기준으로 뽑은 첫 링크 */
  link: string;
  /** 보여 줄 사이트 주소(예: `www.instagram.com`) */
  host: string;
}

function firstLink(text: string): string | null {
  const match = URL_PATTERN.exec(text);
  return match === null ? null : match[0];
}

function hostOf(link: string): string {
  const match = HOST_PATTERN.exec(link);
  if (match === null) return link;
  // `user:pass@host` 모양이면 계정 부분을 떼고 보인다
  return match[1].slice(match[1].lastIndexOf('@') + 1).toLowerCase();
}

/**
 * 공유받은 것에서 담을 링크를 고른다. 주소(`url`)가 오면 그것을, 없으면 함께 온 글(`text`)을 쓴다.
 * 유튜브 · 인스타그램처럼 "제목 https://…" 글로 공유하는 앱도 글을 통째로 보내면 서버가 첫 링크를 뽑는다(I-1).
 * 둘 다 링크가 없으면(메모 앱의 글 · 사진만 등) null — 서버를 부르지 않고 '링크 없음'을 보인다.
 */
export function pickSharedLink(
  props: Pick<InitialProps, 'url' | 'text'>,
): SharedLink | null {
  for (const candidate of [props.url, props.text]) {
    if (candidate === undefined) continue;
    const link = firstLink(candidate);
    if (link !== null) return { value: candidate, link, host: hostOf(link) };
  }
  return null;
}

// ── 메모 · 한도 ────────────────────────────────────────────

/** 메모 최대 글자 수 (스펙 I-1 `memo`) — 웹 담기 영역과 같다 */
export const MEMO_MAX_LENGTH = 200;

/** 메모 칸이 200자에 닿았나 — 더 입력되지 않으니 칸 아래에 알린다. 칸이 막는 기준과 같게 앞뒤 공백까지 센다(웹과 같다) */
export function isMemoAtLimit(memo: string): boolean {
  return memo.length >= MEMO_MAX_LENGTH;
}

/** 오늘 남은 저장 횟수 */
export function remainingSaves(limit: DailyLimit): number {
  return Math.max(limit.limit - limit.used, 0);
}

// ── 상태 ───────────────────────────────────────────────────

/** 담기 영역에 그릴 것 — 열 때 확인한 값 */
export interface ShareForm {
  link: SharedLink;
  /** 오늘 남은 한도. 받지 못했으면 null — 입력은 켜 두고 저장할 때 서버가 다시 판정한다(429) */
  saveLimit: DailyLimit | null;
}

/** 담기 영역에 남는 실패 — 입력과 메모를 그대로 두고 다시 담을 수 있다 */
export type SaveFailure = 'memoTooLong' | 'unknown';

/** 링크를 담을 수 없는 이유 — 앱을 열어 해결한다 */
export type BlockedReason = 'signedOut' | 'signupRequired' | 'consentRequired';

export type ShareState =
  /** 열자마자 세션 · 한도 · 회원 상태를 확인하는 중 */
  | { kind: 'checking' }
  /** 공유받은 것에 링크가 없다 */
  | { kind: 'noLink' }
  | { kind: 'blocked'; reason: BlockedReason }
  /** 담을 수 있다. 앞선 저장이 실패했으면 `failure` */
  | { kind: 'ready'; form: ShareForm; failure: SaveFailure | null }
  | { kind: 'saving'; form: ShareForm; memo: string }
  /** 오늘 저장 한도를 다 썼다 — 입력과 [링크 담기]를 끈다(PRD 4-1 하루 한도) */
  | { kind: 'limitReached'; form: ShareForm }
  /** 새로 담았다(201) */
  | { kind: 'saved'; item: SavedCard }
  /** 이미 담은 링크다(200 `alreadySaved`). 메모를 썼으면 서버가 기존 메모를 바꾸지 않아 버려진다 */
  | { kind: 'duplicate'; item: SavedCard; memoDropped: boolean }
  /** 서버가 링크를 받지 않았다(400) — 공유받은 링크를 고칠 수 없어 다시 담지 않는다 */
  | { kind: 'invalidLink'; reason: 'invalidUrl' | 'urlTooLong' };

export const INITIAL_SHARE_STATE: ShareState = { kind: 'checking' };

/** 열 때 확인한 결과 */
export interface OpenCheck {
  link: SharedLink | null;
  /** 앱 세션이 없거나 서버가 거절했다 */
  sessionEnded: boolean;
  /** 내 정보(A-5). 받지 못했으면 null — 막힌 회원이면 저장할 때 403 으로 알게 된다 */
  me: MyInfo | null;
  saveLimit: DailyLimit | null;
}

/**
 * 저장이 막히는 회원 상태 — 약관 동의(가입)를 먼저 보고, 끝났으면 외부 AI 전송 동의 철회를 본다(서버 A-5 '웹이 보는 순서').
 * 동의 기록이 없는 회원은 `termsAgreementRequired` 가 참이라 가입 쪽이다.
 */
export function blockedReasonOf(me: MyInfo): BlockedReason | null {
  if (me.termsAgreementRequired) return 'signupRequired';
  if (!me.aiTransferAgreed) return 'consentRequired';
  return null;
}

/**
 * 열 때 보일 상태. 사용자가 메모를 쓰기 전에 막힌 것을 먼저 알린다 —
 * 링크 없음 → 로그인 필요 → 가입 · 동의 → 한도 순서다. 앞의 것이 풀려야 뒤의 것이 의미가 있다.
 */
export function openedState(check: OpenCheck): ShareState {
  if (check.link === null) return { kind: 'noLink' };
  if (check.sessionEnded) return { kind: 'blocked', reason: 'signedOut' };
  const blocked = check.me === null ? null : blockedReasonOf(check.me);
  if (blocked !== null) return { kind: 'blocked', reason: blocked };
  const form: ShareForm = { link: check.link, saveLimit: check.saveLimit };
  if (check.saveLimit !== null && remainingSaves(check.saveLimit) === 0)
    return { kind: 'limitReached', form };
  return { kind: 'ready', form, failure: null };
}

/**
 * 저장(I-1) 실패를 나눈 값. `agreementRequired`(403)는 가입이 남았는지 동의를 철회했는지 코드로 가를 수 없어
 * 훅이 내 정보(A-5)를 다시 받아 `signupRequired` · `consentRequired` 로 바꾼 뒤 넘긴다(서버 인증 문서 4절 1번).
 */
export type SaveErrorKind =
  | 'invalidUrl'
  | 'urlTooLong'
  | 'memoTooLong'
  | 'limitExceeded'
  | 'agreementRequired'
  | 'signedOut'
  | 'unknown';

// 서버 `be/api-import.md` I-1 에러 표 · 판정 순서의 403 — 웹 `features/import/utils.ts` 와 같은 표
const SAVE_ERROR_BY_CODE = new Map<string, SaveErrorKind>([
  ['ITEM_INVALID_URL', 'invalidUrl'],
  ['ITEM_URL_TOO_LONG', 'urlTooLong'],
  ['ITEM_MEMO_TOO_LONG', 'memoTooLong'],
  ['ITEM_SAVE_LIMIT_EXCEEDED', 'limitExceeded'],
  ['AUTH_TERMS_AGREEMENT_REQUIRED', 'agreementRequired'],
]);

/** 저장 실패를 나눈다. 앱 세션이 끝났으면 `signedOut`, 코드가 없거나(연결 끊김 · 시간 초과) 모르는 코드면 `unknown` */
export function toSaveErrorKind(error: unknown): SaveErrorKind {
  if (error instanceof AppSessionEndedError) return 'signedOut';
  if (!(error instanceof ApiError) || error.code === null) return 'unknown';
  return SAVE_ERROR_BY_CODE.get(error.code) ?? 'unknown';
}

/** 403 뒤 다시 받은 내 정보로 막힌 이유를 고른다. 받지 못했으면 동의 철회로 본다 — 가입이 남은 회원은 앱에 들어가면 가입 화면으로 간다 */
export function agreementBlockOf(me: MyInfo | null): BlockedReason {
  if (me !== null && me.termsAgreementRequired) return 'signupRequired';
  return 'consentRequired';
}

export type ShareEvent =
  | { type: 'checkStarted' }
  | { type: 'opened'; check: OpenCheck }
  | { type: 'saveRequested'; memo: string }
  | { type: 'saveSucceeded'; result: SaveItemResult }
  | {
      type: 'saveFailed';
      kind: Exclude<SaveErrorKind, 'agreementRequired'> | BlockedReason;
    };

function failedState(
  form: ShareForm,
  kind: Extract<ShareEvent, { type: 'saveFailed' }>['kind'],
): ShareState {
  switch (kind) {
    case 'invalidUrl':
    case 'urlTooLong':
      return { kind: 'invalidLink', reason: kind };
    case 'limitExceeded':
      return { kind: 'limitReached', form };
    case 'signedOut':
    case 'signupRequired':
    case 'consentRequired':
      return { kind: 'blocked', reason: kind };
    case 'memoTooLong':
    case 'unknown':
      return { kind: 'ready', form, failure: kind };
  }
}

/**
 * 다음 상태. 지금 상태에서 일어날 수 없는 사건은 무시한다 — 저장 중에 [링크 담기]를 또 누르거나,
 * 화면이 바뀐 뒤 늦게 온 응답이 상태를 되돌리지 않게.
 */
export function shareReducer(state: ShareState, event: ShareEvent): ShareState {
  switch (event.type) {
    case 'checkStarted':
      return state.kind === 'blocked' ? { kind: 'checking' } : state;
    case 'opened':
      return state.kind === 'checking' ? openedState(event.check) : state;
    case 'saveRequested':
      return state.kind === 'ready'
        ? { kind: 'saving', form: state.form, memo: event.memo }
        : state;
    case 'saveSucceeded':
      if (state.kind !== 'saving') return state;
      if (event.result.alreadySaved)
        return {
          kind: 'duplicate',
          item: event.result.item,
          memoDropped: state.memo.trim() !== '',
        };
      return { kind: 'saved', item: event.result.item };
    case 'saveFailed':
      return state.kind === 'saving'
        ? failedState(state.form, event.kind)
        : state;
  }
}
