import { type BlockedReason, MEMO_MAX_LENGTH } from '@/features/share/utils';

// 공유 시트 문구 — 담기 · 담음 · 이미 담음은 공유 시트 시안을, 앱을 열라는 안내는 PRD 4-1 을 따른다.
// 웹에 이미 있는 문구는 그대로 옮기고 근거를 옆에 적었다. 근거가 `임시` 인 것은 공유 시트에만 필요해 새로 쓴 문구라 디자인 · 기획 확인이 필요하다.

export const SHARE_COPY = {
  /** 공유 시트 시안 제목 */
  title: 'CheckOut에 담기',
  close: '닫기',
  /** 공유 시트 시안 — 담지 않고 닫는다 */
  cancel: '취소',
  /** 임시 — 화면 읽기 프로그램이 읽는 확인 중 표시. PRD · 시안에 없다 */
  checking: '확인하는 중',
  /** PRD 4-1 '필수 약관 동의가 남은 상태에서 공유'(결정 필요) */
  openApp: '앱 열기',
  /** 임시 — 공유받은 것에 링크가 없다 */
  noLink: '담을 수 있는 링크를 찾지 못했어요.',
  /** 공유 시트 시안 CTA */
  save: '담기',
  retrySave: '다시 담기',
  /** 화면 읽기 프로그램이 읽는 저장 중 표시 — 웹 담기 영역과 같은 문구다. 화면에는 로딩만 보인다(시안 '담는 중') */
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
  remaining: (left: number) => `남은 개수 ${left}`,
  /** PRD 4-1 '저장 실패' */
  saveFailed: '링크를 저장하지 못했어요. 다시 시도해 주세요.',
  saved: '링크를 담았어요.',
  duplicate: '이미 담아둔 정보예요.',
  view: '보러가기',
  /** 공유 시트 시안 — 외부 AI 전송 동의 안내. 본문은 PRD COMMON-03 다시 동의 확인 창과 같다 */
  consentTitle: '외부 AI 전송 동의가 필요해요',
  consentDescription:
    '담아둔 정보를 정리하고 채팅 답변을 만들 때 Anthropic(Claude)와 Google(Gemini)로 링크 내용, 담은 이미지, 메모, 질문을 보내요.',
  consentEffect:
    '동의하면 새 링크 저장과 채팅 질문을 바로 다시 쓸 수 있어요. 멈춘 정리도 이어서 진행돼요.',
  /** 공유 시트를 열 때 막힌 경우 — 동의하면 담기 화면으로 바뀐다 */
  agreeAndContinue: '동의하고 계속하기',
  /** [담기]를 누른 뒤 막힌 경우 — 동의하면 바로 저장한다(디자인 답변 12/22) */
  agreeAndSave: '동의하고 담기',
  /** 웹 공통 요청 실패 문구 */
  consentFailed: '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
  /**
   * PRD 4-1 '로그인하지 않았거나 공유 시트의 로그인이 풀림' — 제목과 버튼.
   * 앱에는 로그인돼 있고 공유 시트만 풀렸을 수도 있는데 시트는 둘을 가릴 수 없어, 로그인하라고 하지 않고 앱을 열라고 한다(IMPORT-07)
   */
  signedOutTitle: 'CheckOut 앱을 열어 주세요',
  openCheckOut: 'CheckOut 열기',
  /** 웹 담기 영역 입력 오류(IMPORT-01) */
  invalidUrl: '링크 주소가 맞는지 확인해 주세요.',
  /** 웹 담기 영역 입력 오류(IMPORT-01) */
  urlTooLong: '링크가 너무 길어요. 주소를 다시 확인해 주세요.',
} as const;

/** 담을 수 없는 이유마다 안내 */
export const BLOCKED_COPY: Record<BlockedReason, string> = {
  /** PRD 4-1 — 위 `signedOutTitle` 의 설명 */
  signedOut: '앱을 열고 다시 공유하면 정보를 담을 수 있어요.',
  /** 임시 */
  signupRequired: 'CheckOut 앱에서 가입을 마친 뒤 다시 공유해 주세요.',
};
