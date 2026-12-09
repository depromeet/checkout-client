/**
 * 보낸 질문 말풍선 — 시안 `User Message`(디자인 시스템 2981:21799): 오른쪽 정렬 · 바탕 gray-850 · 흰 글자 `Body 1/Normal - Regular`.
 * 한 줄이면 알약(모서리 끝까지 · 안쪽 8/16), 줄이 넘치면 `Multiline`(모서리 20 · 안쪽 10/16). 사용자 글은 글자로만 넣는다 (C-53).
 * 가정: 시안 Multiline 말풍선 폭 280 을 최대 폭으로 본다.
 * ⚠️ C-56 예외: 최대 폭 280 은 토큰에 없어 시안 값 그대로 쓴다.
 */
import { useLayoutEffect, useRef } from 'react';

interface UserMessageProps {
  content: string;
}

export function UserMessage({ content }: UserMessageProps) {
  const bubbleRef = useRef<HTMLParagraphElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  // 줄 수는 그려 봐야 안다 — 글 조각이 둘 이상의 줄로 나뉘면 여러 줄 모양으로 바꾼다.
  // React 상태가 아니라 `data-multiline` 으로 바꿔 한 번의 그리기 안에서 끝낸다(공용 ChatInput 과 같은 방식)
  useLayoutEffect(() => {
    const bubble = bubbleRef.current;
    const text = textRef.current;
    if (bubble === null || text === null) return;
    bubble.dataset.multiline = String(text.getClientRects().length > 1);
  }, [content]);

  return (
    <div className="flex justify-end">
      <p
        ref={bubbleRef}
        className="max-w-[280px] rounded-full bg-gray-850 px-16 py-8 typo-body-1-normal-regular break-words whitespace-pre-wrap text-white data-[multiline=true]:rounded-20 data-[multiline=true]:py-10"
      >
        <span ref={textRef}>{content}</span>
      </p>
    </div>
  );
}
