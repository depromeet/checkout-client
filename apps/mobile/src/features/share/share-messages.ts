import { type BlockedReason, MEMO_MAX_LENGTH } from '@/features/share/utils';

// 공유 시트 문구 — 담기 · 담음 · 이미 담음 · 로그인 안내는 공유 시트 시안을 따른다.
// 웹에 이미 있는 문구는 그대로 옮기고 근거를 옆에 적었다. 근거가 `임시` 인 것은 공유 시트에만 필요해 새로 쓴 문구라 디자인 · 기획 확인이 필요하다.

export const SHARE_COPY = {
  /** 공유 시트 시안 제목 */
  title: 'CheckOut에 담기',
  close: '닫기',
  /** 공유 시트 시안 — 담지 않고 닫는다 */
  cancel: '취소',
  /** 임시 — 화면 읽기 프로그램이 읽는 확인 중 표시 */
  checking: '확인하는 중',
  /** 임시 — 가입 · 다시 동의는 앱에서 한다 */
  openApp: '앱 열기',
  /** 임시 — 공유받은 것에 링크가 없다 */
  noLink: '담을 수 있는 링크를 찾지 못했어요.',
  /** 공유 시트 시안 CTA */
  save: '담기',
  retrySave: '다시 담기',
  /** 웹 담기 영역 CTA 저장 중 */
  saving: '담는 중',
  /** 화면 읽기 프로그램이 읽는 링크 카드 이름 */
  linkLabel: '링크',
  /** 웹 담기 영역 메모 칸 이름 */
  memoLabel: '메모',
  /** 공유 시트 시안 메모 안내 문구 */
  memoPlaceholder: '메모를 쓰면 분류가 더 정확해져요.',
  /** PRD 4-1 '메모가 200자에 닿음' */
  memoAtLimit: `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`,
  memoCount: (length: number) => `${length}/${MEMO_MAX_LENGTH}`,
  /** PRD 4-1 하루 한도 — 담기 영역 제목 줄 */
  remaining: (left: number, limit: number) => `남은 횟수 ${left}/${limit}`,
  /** PRD 4-1 '저장 실패' */
  saveFailed: '링크를 저장하지 못했어요. 다시 시도해주세요.',
  saved: '링크를 담았어요',
  savedDescription: '정리가 끝나면 컬렉션에서 꺼내 볼 수 있어요.',
  duplicate: '이미 담아 둔 링크예요',
  view: '보러 가기',
  loginRequired: '로그인이 필요해요',
  login: '로그인하기',
  /** 웹 담기 영역 입력 오류(IMPORT-01) */
  invalidUrl: '링크 주소가 맞는지 확인해 주세요.',
  /** 웹 담기 영역 입력 오류(IMPORT-01) */
  urlTooLong: '링크가 너무 길어요. 주소를 다시 확인해 주세요.',
} as const;

/** 담을 수 없는 이유마다 안내 */
export const BLOCKED_COPY: Record<BlockedReason, string> = {
  signedOut: 'CheckOut 앱에서 로그인한 뒤, 다시 공유해 주세요.',
  /** 임시 */
  signupRequired: 'CheckOut 앱에서 가입을 마친 뒤 다시 공유해 주세요.',
  /** 웹 동의 철회 안내 창 제목(PRD COMMON-03) */
  consentRequired: '외부 AI 전송 동의가 필요해요.',
};
