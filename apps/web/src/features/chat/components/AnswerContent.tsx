/**
 * 답변 글 — 굵게 · 목록 · 줄바꿈만 그린다 (PRD 4-4 제약). 글은 React 글자로만 넣고 HTML 로 실행하지 않는다 (C-53).
 * 시안 `AI Message`(2798:19777): `Body 1/Normal` gray-900 · 덩이 사이 4 · 글머리 "•" 뒤 사이 8 · 목록 줄 사이 4. 굵은 첫 줄은 글 안의 `**굵게**` 다 (서버 스펙 2절).
 */
import { AnswerTextLine } from '@/features/chat/components/AnswerTextLine';
import { parseAnswerContent } from '@/features/chat/utils';

interface AnswerContentProps {
  content: string;
}

export function AnswerContent({ content }: AnswerContentProps) {
  const blocks = parseAnswerContent(content);

  return (
    <div className="flex w-full flex-col gap-4 typo-body-1-normal-regular text-gray-900">
      {blocks.map((block, blockIndex) =>
        block.kind === 'list' ? (
          <ul key={blockIndex} className="flex flex-col gap-4">
            {block.items.map((item, itemIndex) => (
              <li key={itemIndex} className="flex gap-8">
                <span aria-hidden>•</span>
                <span className="min-w-0 flex-1">
                  <AnswerTextLine line={item} />
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p key={blockIndex}>
            {block.lines.map((line, lineIndex) => (
              <span key={lineIndex} className="block">
                <AnswerTextLine line={line} />
              </span>
            ))}
          </p>
        ),
      )}
    </div>
  );
}
