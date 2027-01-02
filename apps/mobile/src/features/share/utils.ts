import type { InitialProps } from 'expo-share-extension';

import type { DailyLimit } from '@/features/share/api/daily-limit.schema';
import type { MyInfo } from '@/features/share/api/get-my-info.schema';
import type {
  SavedCard,
  SaveItemResult,
} from '@/features/share/api/save-item.schema';
import {
  type PreprocessingResults,
  preprocessingResultsSchema,
} from '@/features/share/preprocessing-results.schema';
import { ApiError } from '@/lib/api/api-error';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';
import { SHARE_ROUTES } from '@/lib/share-routes';

// 공유 시트의 흐름 — 화면 없이 상태와 이동만 정한다. 화면(`components/`)은 상태를 그리기만 하고, 문구는 `share-messages.ts` 가 붙인다.
// 시안이 바뀌어도(배치 · 문구 · 메모를 받을지 바로 저장할지) 이 파일은 그대로 두는 것이 목표다 —
// 메모를 받지 않고 바로 저장하게 되면 화면이 열리자마자 `save(link, '')` 를 부르면 된다.

// ── 공유받은 내용 ──────────────────────────────────────────

/** 공유받은 것 — iOS 는 expo-share-extension, 안드로이드는 ShareActivity(plugins/with-android-share-activity.js)가 넘긴다 */
export interface SharedContent extends InitialProps {
  /** 안드로이드에서 글과 따로 온 제목(`EXTRA_SUBJECT`) — 크롬은 링크만 글로 주고 페이지 제목은 여기에 넣는다 */
  subject?: string;
}

/** 링크로 보는 것 — `http://` · `https://` 로 시작하는 주소(대소문자 무관). 서버 `SaveInput` · 웹 담기 영역과 같다(스펙 I-1) */
const URL_PATTERN = /https?:\/\/\S+/i;

function firstLink(text: string): string | null {
  const match = URL_PATTERN.exec(text);
  return match === null ? null : match[0];
}

/** 사파리 사전 처리 결과(`share-preprocessing.js`) — 모양이 다르면(다른 앱에서 공유 · 페이지가 막음) null */
function preprocessedPage(
  props: Pick<InitialProps, 'preprocessingResults'>,
): PreprocessingResults | null {
  const parsed = preprocessingResultsSchema.safeParse(
    props.preprocessingResults,
  );
  return parsed.success ? parsed.data : null;
}

/**
 * 공유받은 것에서 담을 링크를 고른다. 주소(`url`)가 오면 그것을, 없으면 사파리 사전 처리 결과의 페이지 주소를,
 * 그것도 없으면 함께 온 글(`text`)에서 찾는다 — 사전 처리를 켜면 사파리가 `url` 을 주지 않을 수 있다(expo-share-extension 문서).
 * 유튜브 · 인스타그램처럼 "제목 https://…" 글로 공유하는 앱은 글에서 서버와 같은 기준으로 첫 링크를 뽑는다(I-1).
 * 모두 링크가 없으면(메모 앱의 글 · 사진만 등) null — 서버를 부르지 않고 '링크 없음'을 보인다.
 */
export function pickSharedLink(
  props: Pick<InitialProps, 'url' | 'text' | 'preprocessingResults'>,
): string | null {
  const page = preprocessedPage(props);
  for (const candidate of [
    props.url,
    page === null ? undefined : page.url,
    props.text,
  ]) {
    if (candidate === undefined) continue;
    const link = firstLink(candidate);
    if (link !== null) return link;
  }
  return null;
}

/** 링크 카드 위 줄(제목)과 아래 줄(링크) */
export interface LinkPreview {
  title: string;
  link: string;
}

/** 주소의 호스트(`www.` 는 뺀다) — RN 의 `URL` 은 `hostname` 을 구현하지 않아 정규식으로 뽑는다 */
const HOST_PATTERN = /^https?:\/\/(?:www\.)?([^/?#\s]+)/i;

/**
 * 링크 카드에 보일 제목 · 링크 — 확장은 페이지를 열어 보지 않는다. 앞에서부터 비어 있지 않은 것을 쓴다(PRD 4-1).
 * 1. 웹페이지 제목 — 사파리는 사전 처리가 페이지에서 읽은 것, 안드로이드는 글과 따로 온 제목
 * 2. 글에서 링크를 뺀 나머지 — "제목 https://…" 글로 공유하는 앱
 * 3. 호스트 — 주소만 왔을 때
 */
export function linkPreviewOf(
  props: Pick<SharedContent, 'text' | 'subject' | 'preprocessingResults'>,
  link: string,
): LinkPreview {
  const page = preprocessedPage(props);
  const title = [page === null ? '' : page.title, props.subject, props.text]
    .map((text = '') => text.replace(link, '').replace(/\s+/g, ' ').trim())
    .find((text) => text !== '');
  if (title !== undefined) return { title, link };
  const host = HOST_PATTERN.exec(link);
  return { title: host === null ? link : host[1], link };
}

/** 링크로 보는 길이 상한 — 스펙 I-1 `ITEM_URL_TOO_LONG`, 웹 담기 영역과 같다 */
export const URL_MAX_LENGTH = 2_048;

/**
 * 저장하기 전에 링크 칸을 서버와 같은 기준으로 본다(스펙 I-1) — 웹 담기 영역 `urlInputError` 와 같은 규칙.
 * 글이 섞여 있어도 링크가 있으면 통과시킨다(서버가 링크만 뽑는다). 비었으면 보지 않는다 — [담기]가 꺼져 있다.
 * 최종 판단은 서버다: 여기를 통과해도 서버가 400 을 주면 그 오류를 칸 아래에 보인다.
 */
export function urlInputError(url: string): LinkInputError | null {
  if (url.trim() === '') return null;
  const link = firstLink(url);
  if (link === null) return 'invalidUrl';
  return link.length > URL_MAX_LENGTH ? 'urlTooLong' : null;
}

// ── 메모 · 한도 ────────────────────────────────────────────

/** 메모 최대 글자 수 (스펙 I-1 `memo`) — 웹 담기 영역과 같다 */
export const MEMO_MAX_LENGTH = 200;

/** 메모 칸이 200자에 닿았나 — 더 입력되지 않으니 칸 아래에 알린다. 칸이 막는 기준과 같게 앞뒤 공백까지 센다(웹과 같다) */
export function isMemoAtLimit(memo: string): boolean {
  return memo.length >= MEMO_MAX_LENGTH;
}

/** 메모가 200자를 넘었나 — 서버와 같이 앞뒤 공백을 뺀 길이로 센다(웹 담기 영역과 같다). 칸이 200자에서 막아 직접 입력으로는 넘지 않는다 */
export function isMemoTooLong(memo: string): boolean {
  return memo.trim().length > MEMO_MAX_LENGTH;
}

/**
 * [담기]를 끌지 — 링크가 비었거나 메모가 200자를 넘었거나 하루 한도를 다 썼으면 끈다(웹 담기 영역 `isSaveDisabled` 와 같다).
 * 링크 형식은 칸 아래 안내가 보일 때만 끈다 — 화면이 `urlInputError` 결과로 따로 정한다
 */
export function isSaveDisabled(
  url: string,
  memo: string,
  exhausted: boolean,
): boolean {
  return url.trim() === '' || isMemoTooLong(memo) || exhausted;
}

/** 오늘 남은 저장 횟수 */
export function remainingSaves(limit: DailyLimit): number {
  return Math.max(limit.limit - limit.used, 0);
}

/** 이만큼 이하로 남으면 남은 횟수를 강조한다 — 웹 담기 영역과 같다(PRD 4-1 하루 한도 "1~3개 남으면", 다 쓴 때 포함) */
export const SAVE_LIMIT_WARNING = 3;

export function isRemainingEmphasized(remaining: number): boolean {
  return remaining <= SAVE_LIMIT_WARNING;
}

// ── 상태 ───────────────────────────────────────────────────

/** 담기 영역에 그릴 것 — 열 때 확인한 값 */
export interface ShareForm {
  /** 링크 카드에 보이는 공유 주소 */
  link: string;
  /** 오늘 남은 한도. 받지 못했으면 null — 입력은 켜 두고 저장할 때 서버가 다시 판정한다(429) */
  saveLimit: DailyLimit | null;
}

/** 링크 칸 아래에 보이는 오류 — 웹 담기 영역과 같다 */
export type LinkInputError = 'invalidUrl' | 'urlTooLong';

/** 담기 영역에 남는 실패 — 입력과 메모를 그대로 두고 고쳐서 다시 담을 수 있다. `unknown` 말고는 칸 아래에 보인다 */
export type SaveFailure = LinkInputError | 'memoTooLong' | 'unknown';

/** 링크를 담을 수 없는 이유 — 앱을 열어 해결한다 */
export type BlockedReason = 'signedOut' | 'signupRequired';

/** 시트 안에서 번갈아 보이는 두 내용 — 담기 화면과 외부 AI 전송 동의 안내(IMPORT-07) */
export type SharePanel = 'form' | 'consent';

export type ShareState =
  /** 열자마자 세션 · 한도 · 회원 상태를 확인하는 중 */
  | { kind: 'checking' }
  /** 공유받은 것에 링크가 없다 */
  | { kind: 'noLink' }
  | { kind: 'blocked'; reason: BlockedReason }
  /** 외부 AI 전송 동의를 철회했다 — 같은 시트에서 동의를 받는다 */
  | {
      kind: 'consentRequired';
      form: ShareForm;
      /** [담기]를 누른 뒤 막혔으면 그때 쓴 메모 — 동의하면 바로 저장한다. 열 때부터 막혔으면 null */
      pendingMemo: string | null;
      phase: 'idle' | 'submitting' | 'failed';
    }
  /** 담을 수 있다. 앞선 저장이 실패했으면 `failure` */
  | { kind: 'ready'; form: ShareForm; failure: SaveFailure | null }
  /** `panel` — [동의하고 담기]로 저장하면 결과가 나올 때까지 동의 안내를 그대로 보인다 */
  | { kind: 'saving'; form: ShareForm; memo: string; panel: SharePanel }
  /** 오늘 저장 한도를 다 썼다 — 입력과 [담기]를 끈다(PRD 4-1 하루 한도) */
  | { kind: 'limitReached'; form: ShareForm }
  /** 결과 토스트로 전환할 때 시트가 내려가는 동안은 보이던 내용을 유지한다. */
  | { kind: 'saved'; form: ShareForm; panel: SharePanel; item: SavedCard }
  /** 이미 담은 링크다(200 `alreadySaved`). 메모를 썼으면 서버가 기존 메모를 바꾸지 않아 버려진다 */
  | {
      kind: 'duplicate';
      form: ShareForm;
      panel: SharePanel;
      item: SavedCard;
      memoDropped: boolean;
    };

/** 시트에 보일 내용 */
export function sharePanelOf(state: ShareState): SharePanel {
  if (state.kind === 'consentRequired') return 'consent';
  return 'panel' in state ? state.panel : 'form';
}

/** 저장하거나 동의를 처리하는 중 — 결과가 나올 때까지 시트를 닫지 못하게 막는다 */
export function isRequestPending(state: ShareState): boolean {
  if (state.kind === 'consentRequired') return state.phase === 'submitting';
  return state.kind === 'saving';
}

/** 담기 화면 · 동의 안내로 그리는 상태 — 링크가 없거나 앱에서 풀어야 하는 상태는 뺀다 */
export type ShareSheetState = Exclude<
  ShareState,
  { kind: 'noLink' } | { kind: 'blocked' }
>;

export type ShareToastKind = 'saved' | 'duplicate';

export function shareToastOf(state: ShareState): ShareToastKind | null {
  return state.kind === 'saved' || state.kind === 'duplicate'
    ? state.kind
    : null;
}

/**
 * iOS 에서 끌어내려도 시트를 닫지 않을 때 — 처리하는 동안과, 그 결과 토스트가 끝날 때까지.
 * 응답이 오자마자 풀면, 로딩을 보고 끌어내린 손이 조금 늦게 닿았을 때 토스트를 보지 못한 채 닫힌다(PR #328 리뷰).
 */
export function holdsSheet(state: ShareState): boolean {
  return isRequestPending(state) || shareToastOf(state) !== null;
}

// 디자인 시스템 규칙 — 버튼이 없으면 토스트 1.5초, [보러가기]처럼 버튼이 있으면 스낵바 3초(IMPORT-07).
const TOAST_DURATION_MS = { saved: 1_500, duplicate: 3_000 } as const;

export function shareToastDuration(
  kind: ShareToastKind,
  screenReaderEnabled: boolean,
): number | null {
  return screenReaderEnabled ? null : TOAST_DURATION_MS[kind];
}

/**
 * 앱의 어느 화면을 여나. [보러가기]는 정리 중이면 컬렉션 전체 목록, 아니면 상세다(PRD 4-1 '이미 저장한 링크', 웹 `isOrganizingCard` 와 기준을 맞춘다). 가입은 앱 첫 화면에서 처리한다.
 * 앱을 열라는 안내의 [CheckOut 열기]는 로그인 화면을 연다 — 앱에 로그인돼 있으면 웹이 첫 화면으로 보낸다(웹 `toProxyRedirect`).
 */
export function shareAppPath(state: ShareState): string {
  if (state.kind === 'duplicate') {
    const { itemId, chip, reclassifying } = state.item;
    const isOrganizing =
      chip === 'PENDING' || (chip === 'PROCESSING' && !reclassifying);
    return isOrganizing
      ? SHARE_ROUTES.collectionAll
      : SHARE_ROUTES.item(itemId);
  }
  if (state.kind === 'blocked' && state.reason === 'signedOut')
    return SHARE_ROUTES.login;
  return SHARE_ROUTES.home;
}

// 입력 오류는 각 칸에 알리고, 연결 끊김 · 시간 초과 등은 제목 아래 안내와 [다시 담기]를 함께 보인다.
export function isRetryableSaveFailure(state: ShareState): boolean {
  return state.kind === 'ready' && state.failure === 'unknown';
}

export const INITIAL_SHARE_STATE: ShareState = { kind: 'checking' };

/** 열 때 확인한 결과 */
export interface OpenCheck {
  link: string | null;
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
export function blockedReasonOf(
  me: MyInfo,
): 'signupRequired' | 'consentRequired' | null {
  if (me.termsAgreementRequired) return 'signupRequired';
  if (!me.aiTransferAgreed) return 'consentRequired';
  return null;
}

/**
 * 열 때 보일 상태. 사용자가 메모를 쓰기 전에 막힌 것을 먼저 알린다 —
 * 링크 없음 → 로그인 필요 → 가입 → 한도 → 외부 AI 전송 동의 순서다. 앞의 것이 풀려야 뒤의 것이 의미가 있다.
 * 한도를 다 썼으면 동의해도 바로 담을 수 없어 동의보다 먼저 알린다(IMPORT-07).
 */
export function openedState(check: OpenCheck): ShareState {
  if (check.link === null) return { kind: 'noLink' };
  if (check.sessionEnded) return { kind: 'blocked', reason: 'signedOut' };
  const blocked = check.me === null ? null : blockedReasonOf(check.me);
  if (blocked === 'signupRequired') return { kind: 'blocked', reason: blocked };
  const form: ShareForm = { link: check.link, saveLimit: check.saveLimit };
  if (form.saveLimit !== null && remainingSaves(form.saveLimit) === 0)
    return { kind: 'limitReached', form };
  if (blocked === 'consentRequired')
    return { kind: blocked, form, pendingMemo: null, phase: 'idle' };
  return { kind: 'ready', form, failure: null };
}

/**
 * 저장(I-1) 실패를 나눈 값. `agreementRequired`(403)는 가입이 남았는지 동의를 철회했는지 코드로 가를 수 없어
 * resolveSaveFailure가 내 정보(A-5)를 다시 받아 `signupRequired` · `consentRequired` 로 바꾼 뒤 넘긴다(서버 인증 문서 4절 1번).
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
]);

/** 저장 실패를 나눈다. 앱 세션이 끝났으면 `signedOut`, 코드가 없거나(연결 끊김 · 시간 초과) 모르는 코드면 `unknown` */
export function toSaveErrorKind(error: unknown): SaveErrorKind {
  if (error instanceof AppSessionEndedError) return 'signedOut';
  if (!(error instanceof ApiError) || error.code === null) return 'unknown';
  if (error.status === 403 && error.code === 'AUTH_TERMS_AGREEMENT_REQUIRED')
    return 'agreementRequired';
  return SAVE_ERROR_BY_CODE.get(error.code) ?? 'unknown';
}

export type SaveFailureKind =
  | Exclude<SaveErrorKind, 'agreementRequired'>
  | 'signupRequired'
  | 'consentRequired';
export type ConsentResult = 'agreed' | BlockedReason | 'failed';

export type ShareEvent =
  | { type: 'opened'; check: OpenCheck }
  | { type: 'saveRequested'; memo: string }
  | { type: 'saveSucceeded'; result: SaveItemResult }
  | { type: 'saveFailed'; kind: SaveFailureKind }
  | { type: 'consentSubmitted' }
  | { type: 'consentFinished'; result: ConsentResult };

function failedState(
  { form, memo, panel }: Extract<ShareState, { kind: 'saving' }>,
  kind: SaveFailureKind,
): ShareState {
  switch (kind) {
    case 'limitExceeded':
      return { kind: 'limitReached', form };
    case 'signedOut':
    case 'signupRequired':
      return { kind: 'blocked', reason: kind };
    case 'consentRequired':
      // 방금 동의했는데 또 막혔으면 말없이 버튼만 되돌리지 않고 실패를 알린다.
      return {
        kind,
        form,
        pendingMemo: memo,
        phase: panel === 'consent' ? 'failed' : 'idle',
      };
    case 'invalidUrl':
    case 'urlTooLong':
    case 'memoTooLong':
    case 'unknown':
      return { kind: 'ready', form, failure: kind };
  }
}

/**
 * 다음 상태. 지금 상태에서 일어날 수 없는 사건은 무시한다 — 저장 중에 [담기]를 또 누르거나,
 * 화면이 바뀐 뒤 늦게 온 응답이 상태를 되돌리지 않게.
 */
export function shareReducer(state: ShareState, event: ShareEvent): ShareState {
  switch (event.type) {
    case 'consentSubmitted':
      return state.kind === 'consentRequired' && state.phase !== 'submitting'
        ? { ...state, phase: 'submitting' }
        : state;
    case 'consentFinished': {
      if (state.kind !== 'consentRequired' || state.phase !== 'submitting')
        return state;
      const { form, pendingMemo } = state;
      if (event.result === 'failed') return { ...state, phase: 'failed' };
      if (event.result !== 'agreed')
        return { kind: 'blocked', reason: event.result };
      return pendingMemo === null
        ? { kind: 'ready', form, failure: null }
        : { kind: 'saving', form, memo: pendingMemo, panel: 'consent' };
    }
    case 'opened':
      return state.kind === 'checking' ? openedState(event.check) : state;
    case 'saveRequested':
      return state.kind === 'ready'
        ? {
            kind: 'saving',
            form: state.form,
            memo: event.memo,
            panel: 'form',
          }
        : state;
    case 'saveSucceeded':
      if (state.kind !== 'saving') return state;
      if (event.result.alreadySaved)
        return {
          kind: 'duplicate',
          form: state.form,
          panel: state.panel,
          item: event.result.item,
          memoDropped: state.memo.trim() !== '',
        };
      return {
        kind: 'saved',
        form: state.form,
        panel: state.panel,
        item: event.result.item,
      };
    case 'saveFailed':
      return state.kind === 'saving' ? failedState(state, event.kind) : state;
  }
}
