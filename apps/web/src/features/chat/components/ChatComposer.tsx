'use client';

/**
 * 질문 입력창 — 시안 `Chat Input` Glass=True (CHAT-02 · CHAT-04, 시안 2798:19777 · 3015:24454). 안쪽 위아래 16 · 좌우 20.
 * 모양 · 여러 줄 · 500자 안내(Mini Toast)는 공용 `ChatInput` 이 그린다. 여기는 값과 보내기만 쥔다.
 * 꺼진 동안(`disabled` — 외부 AI 전송 동의 철회)은 입력과 보내기를 모두 막는다.
 * 답변을 기다리거나 저장물이 0개면(`sendDisabled`) 입력창은 기본 상태로 두고 보내기만 막는다 (PRD CHAT-05 · CHAT-06, 시안 2798:19766 · 3012:60229). 칸 안 문구는 부르는 쪽이 상태에 맞춰 넘긴다.
 * 입력창 위 안내(`notice`, 동의 철회)는 입력창과 사이 16 (시안 3009:21700 `Chat/Composer`).
 * 묶음 뒤에는 투명 → 흰색 그라데이션을 깔아 뒤로 지나가는 대화와 가른다 — 안내 · 500자 안내로 높아지면 같이 늘어난다.
 * Enter 는 보내고 Shift+Enter 는 줄을 바꾼다. 한글 조합 중의 Enter 는 글자를 확정하는 키라 보내지 않는다.
 */
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';

import { ChatInput } from '@/components/chat-input/ChatInput';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { isSendableQuestion } from '@/features/chat/utils';

interface ChatComposerProps {
  /** 입력과 보내기를 모두 막는다 */
  disabled: boolean;
  /** 입력은 두고 보내기만 막는다 */
  sendDisabled: boolean;
  /** 칸 안 문구 — 화면 낭독기가 읽는 칸 이름도 같다 */
  placeholder: string;
  /** 입력창 위 안내 */
  notice?: ReactNode;
  /**
   * 보내기가 막히면 부르는 쪽이 `restoreQuestion` 으로 쓴 글을 입력창에 되돌린다.
   * 그사이 새로 쓴 글이 있으면 덮지 않고 `false` 를 돌려준다
   */
  onSend: (question: string, restoreQuestion: () => boolean) => void;
}

export function ChatComposer({
  disabled,
  sendDisabled,
  placeholder,
  notice,
  onSend,
}: ChatComposerProps) {
  const [value, setValue] = useState('');
  // 요청이 끝난 뒤 되돌릴 때 지금 쓴 글이 있는지 본다 — 보낼 때 그린 `value` 는 이미 옛 값이다
  const latestValueRef = useRef('');

  const updateValue = (next: string) => {
    latestValueRef.current = next;
    setValue(next);
  };

  const handleSend = () => {
    if (disabled || sendDisabled || !isSendableQuestion(value)) return;
    const question = value;
    // 앞뒤 공백은 보내기 훅(useSendQuestion)이 뺀다
    onSend(question, () => {
      if (latestValueRef.current !== '') return false;
      updateValue(question);
      return true;
    });
    updateValue('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    handleSend();
  };

  return (
    // ⚠️ C-56 예외: 그라데이션이 흰색에 닿는 자리(65.87%)는 시안 `Chat/Composer` 의 채움 값 그대로다 — 토큰이 없다
    <div className="bg-linear-to-b from-white/0 to-white to-[65.87%] px-20 py-16">
      {/* 화면 아래에 뜨는 토스트(`FloatingToast`)가 안내와 입력창을 덮지 않고 그 위 16 에 뜨게 한다 — 위 투명 여백은 재지 않는다 */}
      <div data-bottom-bar className="flex flex-col gap-16">
        {notice}
        <ChatInput
          glass
          value={value}
          onChange={(event) => updateValue(event.target.value)}
          onKeyDown={handleKeyDown}
          // 휴대폰 키보드의 엔터 키를 "보내기"로 — 엔터가 보내기인 동작과 맞춘다
          enterKeyHint="send"
          onSend={handleSend}
          disabled={disabled}
          sendDisabled={sendDisabled}
          placeholder={placeholder}
          aria-label={placeholder}
          sendLabel={CHAT_COPY.sendLabel}
        />
      </div>
    </div>
  );
}
