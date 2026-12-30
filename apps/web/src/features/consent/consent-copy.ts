// 외부 AI 전송 동의 문구 — 여러 화면(개인정보 및 데이터 관리 · 채팅 · 가져오기)이 같은 창을 띄워 한곳에 둔다.
// 시안 `COMMON-03 / 다시 동의 확인`(3177:30040) · PRD COMMON-03(12/7 확정) 그대로.
// 본문의 "담은 이미지"는 이미지 담기의 약관 버전을 올릴 때 넣는다(PRD 결정 기록 12/26 · 12/27, #447)
export const AI_REAGREE_COPY = {
  title: '외부 AI 전송에 다시 동의할까요?',
  /** 본문 두 줄 */
  description: [
    '담아둔 정보를 정리하고 채팅 답변을 만들 때 Anthropic(Claude)와 Google(Gemini)로 링크 내용, 메모, 질문을 보내요.',
    '동의하면 새 링크 저장과 채팅 질문을 바로 다시 쓸 수 있어요. 멈춘 정리도 이어서 진행돼요.',
  ],
  cancel: '취소',
  confirm: '동의하기',
} as const;

/**
 * 동의를 철회한 동안 막은 버튼(채팅 [다시 시도하기] · 가져오기 [링크 담기] · [다시 정리])을 누르면 뜨는 안내 창과,
 * 철회 안내 줄의 [다시 동의하기] — 시안 프레임은 없고 PRD COMMON-03 문구
 */
export const CONSENT_REQUIRED_COPY = {
  title: '외부 AI 전송 동의가 필요해요.',
  cancel: '취소',
  reagree: '다시 동의하기',
} as const;
