import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import type {
  ImageRejectReason,
  PreparedImage,
  PrepareImageResult,
} from '@/features/import/import-image';
import { ApiError } from '@/lib/api/api-error';
import type { ImportLimits } from '@/lib/api/get-import-limits.schema';
import type { ImportCard, ItemDailyLimit } from '@/lib/api/import-card.schema';
import { remainingCount } from '@/lib/query/utils';
import { URL_MAX_LENGTH } from '@/lib/safe-url';

/** 링크 저장(I-1) 실패를 화면 상태로 나눈 값. 안내 문구는 화면이 붙인다 */
export type SaveErrorKind =
  | 'invalidUrl'
  | 'urlTooLong'
  | 'memoTooLong'
  | 'limitExceeded'
  | 'consentRequired'
  | 'unknown';

// 서버 `be/api-import.md` I-1 에러 표 · 판정 순서의 403
const SAVE_ERROR_BY_CODE = new Map<string, SaveErrorKind>([
  ['ITEM_INVALID_URL', 'invalidUrl'],
  ['ITEM_URL_TOO_LONG', 'urlTooLong'],
  ['ITEM_MEMO_TOO_LONG', 'memoTooLong'],
  ['ITEM_SAVE_LIMIT_EXCEEDED', 'limitExceeded'],
  ['AUTH_TERMS_AGREEMENT_REQUIRED', 'consentRequired'],
]);

/** 서버가 준 에러 코드로 나누고, 코드가 없거나(연결 끊김 · 시간 초과) 모르는 코드면 `unknown` — 저장 실패 안내 */
export function toSaveErrorKind(error: unknown): SaveErrorKind {
  if (!(error instanceof ApiError) || error.code === null) return 'unknown';
  return SAVE_ERROR_BY_CODE.get(error.code) ?? 'unknown';
}

/**
 * 이미 담은 링크가 아직 정리 중인가 — [보러가기]가 상세 대신 컬렉션 전체 목록으로 간다 (PRD 4-1 '이미 저장한 링크', 스펙 `be/api-import.md` [보러가기] 기준).
 * 메모로 분류 중(`reclassifying`)이면 정리는 끝나 상세를 볼 수 있다. 앱 공유 시트(`shareAppPath`)와 기준을 맞춘다
 */
export function isOrganizingCard({
  chip,
  reclassifying,
}: Pick<ImportCard, 'chip' | 'reclassifying'>): boolean {
  return chip === 'PENDING' || (chip === 'PROCESSING' && !reclassifying);
}

/** 이만큼 이하로 남으면 남은 횟수를 강조한다 (PRD 4-1 하루 한도 "1~3개 남으면", 시안 '한도 3회 이하') */
export const SAVE_LIMIT_WARNING = 3;

export interface SaveLimitStatus {
  /** 참이면 남은 횟수를 강조한다 — 3개 이하, 다 쓴 때 포함(시안 '한도 3회 이하' · 'Limit') */
  emphasized: boolean;
  /** 참이면 링크 · 메모 입력과 저장 버튼을 끄고 하루 한도 안내를 보인다 (스펙 I-4) */
  exhausted: boolean;
}

/** 남은 저장 개수를 강조할지 · 입력을 끌지 — I-4 `save` · I-1 `saveLimit` 으로 정한다 */
export function saveLimitStatus(save: ItemDailyLimit): SaveLimitStatus {
  const remaining = remainingCount(save);
  return {
    emphasized: remaining <= SAVE_LIMIT_WARNING,
    exhausted: remaining === 0,
  };
}

/** 담기 시트의 한도 문구 — 시안 "남은 개수 20" */
export function saveCountLabel(save: ItemDailyLimit): string {
  return `남은 개수 ${remainingCount(save)}`;
}

/** 메모 최대 글자 수 (스펙 I-1 `memo`) */
export const MEMO_MAX_LENGTH = 200;

/** 메모가 200자에 닿았을 때 칸 아래 안내 (PRD 4-1 화면 상태) */
export const MEMO_LIMIT_MESSAGE = `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`;

/** 메모 글자 수 — 서버와 같이 앞뒤 공백을 뺀 JS `length` (스펙 컬렉션 S-6 세는 법) */
export function memoLength(memo: string): number {
  return memo.trim().length;
}

/**
 * 메모가 200자를 넘었나 — 입력 칸이 200자에서 막아 직접 입력으로는 넘지 않는다.
 * 화면이 값을 넣어 줄 때(저장 실패 뒤 되살림 등)를 위해 [담기]는 이 기준으로 끈다
 */
export function isMemoTooLong(memo: string): boolean {
  return memoLength(memo) > MEMO_MAX_LENGTH;
}

/**
 * 메모 칸이 200자에 닿았나 — 더 입력되지 않으니 칸 아래에 알린다(시안 PROCESS-02 메모 200자 초과: Error · "200/200").
 * 입력 칸이 막는 기준과 같게 앞뒤 공백까지 센다
 */
export function isMemoAtLimit(memo: string): boolean {
  return memo.length >= MEMO_MAX_LENGTH;
}

/** 링크로 보는 것 — `http://` · `https://` 로 시작하는 주소(대소문자 무관, 서버 `SaveInput` 과 같다). 글이 섞여 있으면 첫 링크만 본다(스펙 I-1) */
const URL_PATTERN = /https?:\/\/\S+/i;

/**
 * 저장하기 전에 링크 칸을 서버와 같은 기준으로 본다(스펙 I-1) — 시안처럼 누르기 전에 칸 아래에 알리려고.
 * 글이 섞여 있어도 링크가 있으면 통과시킨다(서버가 링크만 뽑는다). 비었으면 보지 않는다 — [담기]가 꺼져 있다.
 * 최종 판단은 서버다: 여기를 통과해도 서버가 400 을 주면 그 오류를 보인다.
 */
export function urlInputError(
  url: string,
): Extract<SaveErrorKind, 'invalidUrl' | 'urlTooLong'> | null {
  if (url.trim() === '') return null;
  const match = URL_PATTERN.exec(url);
  if (match === null) return 'invalidUrl';
  return match[0].length > URL_MAX_LENGTH ? 'urlTooLong' : null;
}

/**
 * [담기]를 끌지 — 링크가 비었거나(PRD '빈 입력') 메모가 200자를 넘었거나 하루 한도를 다 썼으면 끈다.
 * 링크 형식은 칸 아래 안내가 보일 때만 끈다 — 화면이 `urlInputError` 결과로 따로 정한다
 */
export function isSaveDisabled(
  url: string,
  memo: string,
  exhausted: boolean,
): boolean {
  return url.trim() === '' || isMemoTooLong(memo) || exhausted;
}

/** 이미지 담기 실패 — 시안 IMPORT-09 토스트 */
export const IMAGE_SAVE_FAILED_MESSAGE =
  '이미지를 저장하지 못했어요. 다시 시도해주세요.';

/** 담을 수 없는 이미지를 골랐을 때의 토스트 (PRD IMPORT-09). 지원하지 않는 형식 · 깨진 파일의 문구는 디자인 답변(#441)이다 */
export const IMAGE_REJECT_MESSAGE: Record<ImageRejectReason, string> = {
  gif: 'GIF는 담을 수 없어요.',
  tooLong: '너무 긴 이미지는 담을 수 없어요.',
  tooLarge: '10MB가 넘는 이미지는 담을 수 없어요.',
  unsupported: '지원하지 않는 파일 형식이에요.',
  broken: '파일이 손상되어 열 수 없어요.',
  // 파일이 아니라 기기가 읽지 못한 것이라 다시 고르면 될 수 있다
  unreadable: IMAGE_SAVE_FAILED_MESSAGE,
};

/** 여러 장을 골라 담을 수 없는 것만 뺐을 때의 토스트 (PRD IMPORT-09) */
export const imagesExcludedMessage = (count: number) =>
  `담을 수 없는 이미지 ${count}개는 제외했어요.`;

/**
 * 잠시 뒤 다시 보내면 될 수 있는 실패인지 — 연결이 끊겼거나 서버가 잠깐 받지 못했다(스펙 I-10 의 503).
 * 한도 초과(429)는 다시 보내도 같아 `isPermanent` 대신 따로 본다
 */
export function isTemporaryFailure(error: unknown) {
  if (!(error instanceof ApiError)) return false;
  if (error.kind === 'network' || error.kind === 'timeout') return true;
  return error.kind === 'http' && error.status !== null && error.status >= 500;
}

/** 올린 이미지를 더 쓸 수 없는지 — 올린 지 24시간이 지났거나 담은 뒤 지웠다 (스펙 I-11). 다시 올리면 담을 수 있다 */
export function isUploadedImageGone(error: unknown) {
  return error instanceof ApiError && error.code === 'ITEM_IMAGE_NOT_FOUND';
}

/** 앞서 한 번에 담은 것의 정리가 끝나지 않아 거절됐는지 — 다른 기기에서 담은 것도 같다 (스펙 I-7) */
export function isBatchInProgress(error: unknown) {
  return error instanceof ApiError && error.code === 'ITEM_BATCH_IN_PROGRESS';
}

export interface PreparedImages {
  /** 담을 수 있는 이미지 — 고른 순서 그대로다 */
  images: PreparedImage[];
  /** 담을 수 없어 뺀 장수 */
  rejectedCount: number;
}

/** 여러 장을 준비한 결과에서 담을 수 없는 것만 뺀다 (PRD IMPORT-09) */
export function withoutRejected(
  results: readonly PrepareImageResult[],
): PreparedImages {
  const images = results.flatMap((result) =>
    result.kind === 'ready'
      ? [{ image: result.image, originalHash: result.originalHash }]
      : [],
  );
  return { images, rejectedCount: results.length - images.length };
}

/** 원본이 같은 이미지는 한 장만 남긴다. 고른 순서를 지킨다 */
export function uniqueImages(
  images: readonly PreparedImage[],
): PreparedImage[] {
  // Map 은 처음 넣은 순서를 지킨다
  return [
    ...new Map(images.map((image) => [image.originalHash, image])).values(),
  ];
}

/** 한 번에 담은 것의 진행 상황(I-8)을 다시 받는 간격 */
export const BATCH_POLL_INTERVAL_MS = 5_000;

/** 정리가 끝난 비율(%). 하나라도 남았으면 100 이 되지 않게 내린다. 먼저 나누면 소수 오차로 1 낮아질 수 있어(57/100 → 56) 곱한 뒤 나눈다 */
export function batchPercent({
  finishedCount,
  totalCount,
}: Pick<ImportBatch, 'finishedCount' | 'totalCount'>): number {
  return totalCount === 0 ? 0 : Math.floor((finishedCount * 100) / totalCount);
}

/** 앞서 본 것과 같은 담기이고 정리가 더 끝났는지 */
export function hasBatchProgressed(
  previous: ImportBatch | null,
  current: ImportBatch | null,
): boolean {
  return (
    previous !== null &&
    current !== null &&
    previous.batchId === current.batchId &&
    previous.finishedCount !== current.finishedCount
  );
}

/** 정리가 끝난 비율을 알리는 글 — 담는 중 화면과 배너가 같이 쓴다 */
export const percentLabel = (percent: number) => `${percent}% 완료`;

/** 담기 전 이미지를 준비하는 동안의 진행 — 담는 중 화면과 배너가 같이 쓴다 (디자인 답변) */
export const preparingLabel = (preparedCount: number, totalCount: number) =>
  `준비 중 ${preparedCount}/${totalCount}`;

export const BATCH_TYPE_NAME: Record<ImportBatch['type'], string> = {
  LINK: '링크',
  IMAGE: '이미지',
};

/** 담은 종류의 이번 주 한도. 서버가 종류별 한도를 주지 않으면 null */
export function weeklyLimitOf(
  { saveByType }: ImportLimits,
  type: ImportBatch['type'],
): ItemDailyLimit | null {
  if (saveByType === null) return null;
  return type === 'IMAGE' ? saveByType.image : saveByType.link;
}

/**
 * 한 번에 담을 수 있는 이미지 장수 — 이번 주 남은 개수와 서버의 한 번 최대 장수 중 작은 값(PRD IMPORT-09). 둘 다 모르면 null.
 * 최대 장수 0 은 이미지 API 를 끈 서버라 장수로 보지 않는다 — 몇 장을 빼도 담을 수 없어, 올리기 실패로 알린다
 */
export function maxImagesAtOnce(limits: ImportLimits): number | null {
  const weekly = weeklyLimitOf(limits, 'IMAGE');
  const counts = [
    weekly === null ? null : remainingCount(weekly),
    limits.imageBatchMax === 0 ? null : limits.imageBatchMax,
  ].filter((count) => count !== null);
  return counts.length === 0 ? null : Math.min(...counts);
}
