// 채팅 화면 문구 — 시안 Design_UI 12/8 20:49 스냅숏(`CHAT-0X / …` 화면) 글자 그대로. 시안이 문구의 정본이다 (AGENTS.md)
// 500자 안내("500자까지 입력할 수 있어요")는 공용 ChatInput 이 가진다
export const CHAT_COPY = {
  /** 첫 진입 인사 두 줄 — 첫 줄 앞에 "<닉네임>님 " 이 붙는다 (PRD 4-4 화면 상태, 시안 3015:29592) */
  greetingWelcome: '어서 오세요.',
  greetingAsk: '어떤 정보를 꺼내드릴까요?',
  /** 저장물 0개 안내 두 줄 (PRD CHAT-05, 시안 3012:60229) */
  noSavedItemsTitle: [
    '꺼내볼 정보가 아직 없네요.',
    '첫 번째 관심사를 담아볼까요?',
  ],
  /** 저장물 0개일 때 컬렉션의 담기 메뉴로 보내는 버튼 (PRD CHAT-05, #457) */
  addItem: '정보 담기',
  /** 입력칸 문구 — 들어올 때마다 하나를 골라 보여 준다. 한 문장에 한 가지만 담아 좁은 폭에서도 잘리지 않게(디자인 제안 12/18, #332) */
  placeholders: [
    '하려는 일을 적어 주세요',
    '기억나는 단서를 적어 주세요',
    '무엇이든 적어 주세요',
    '예: 다음 주 발표 준비',
    '예: 제주 여행',
  ],
  answerLoading: '모아둔 정보를 살펴보고 있어요.',
  answerFailed: '답변을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
  limitExceeded: '오늘은 더 물어볼 수 없어요. 내일 다시 와주세요.',
  retry: '다시 시도하기',
  memoBadge: '메모',
  /** 이미지 저장물의 날짜 앞에 붙인다 — "이미지 · 2026.11.20" */
  imageLabel: '이미지',
  deletedItem: '삭제된 정보예요.',
  processingNotice: '방금 담은 정보는 정리가 끝나면 꺼내볼 수 있어요.',
  dailyLimitTitle: '하루 질문 한도',
  dailyLimitDescription: '질문 한도는 매일 다시 채워져요.',
  startNewChat: '새 대화 시작하기',
  newChatConfirmTitle: '새 대화를 시작할까요?',
  newChatConfirmDescription: '지금까지 나눈 대화는 다시 볼 수 없어요.',
  cancel: '취소',
  /** 외부 AI 전송 동의를 철회한 동안 — 입력창 위 안내 · 입력창 안 문구 (시안 3009:21700, PRD COMMON-03) */
  consentWithdrawnNotice:
    '외부 AI 전송 동의를 철회해서 지금은 질문할 수 없어요. 나눈 대화는 그대로 볼 수 있어요.',
  consentWithdrawnPlaceholder: '동의하면 물어볼 수 있어요',
  /** 대화가 있는데 저장물이 0개 — 입력창 위 안내 (디자인 답변 12/10, 동의 철회 안내와 같은 상자) */
  noSavedItemsNotice:
    '담아둔 정보가 없어서 지금은 질문할 수 없어요. 정보를 담으면 다시 물어볼 수 있어요.',
  // 시안에 없는 문구 — 실패 토스트 넷은 PRD 4-4 예외 상황이 정본이고, 나머지 셋은 화면 낭독기 이름이다(보이지 않음)
  moreLabel: '더보기',
  scrollToLatest: '최신 메시지',
  sendLabel: '보내기',
  newChatFailed: '새 대화를 시작하지 못했어요. 다시 시도해 주세요.',
  olderFailed: '대화를 불러오지 못했어요. 다시 시도해 주세요.',
  sendFailed: '질문을 보내지 못했어요. 다시 시도해 주세요.',
  /** [다시 시도하기] 실패 — 화면에 실패 안내가 남아 있어 무엇이 실패했는지 되풀이하지 않는다 */
  tryAgainLater: '잠시 후 다시 시도해 주세요.',
} as const;
