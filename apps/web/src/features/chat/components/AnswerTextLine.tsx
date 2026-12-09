/**
 * 답변 글 한 줄 — `**굵게**` 조각(시안 요약 줄)만 `Headline 2/Bold` 로 그린다 (AnswerContent, 시안 3015:27580).
 */
import type { AnswerLine } from '@/features/chat/utils';

interface AnswerTextLineProps {
  line: AnswerLine;
}

export function AnswerTextLine({ line }: AnswerTextLineProps) {
  return line.map((run, index) =>
    run.bold ? (
      // 글은 바뀌지 않고 순서만 의미가 있어 자리 번호를 키로 쓴다
      <strong key={index} className="typo-headline-2-bold">
        {run.text}
      </strong>
    ) : (
      <span key={index}>{run.text}</span>
    ),
  );
}
