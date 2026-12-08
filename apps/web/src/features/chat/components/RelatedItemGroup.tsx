/**
 * 관련 저장물 한 묶음 — 답변에 쓴 것, 또는 "관련자료" 아래의 것 (RelatedItemList). 사이 8.
 */
import type { Reference } from '@/features/chat/api/chat-message.schema';
import { RelatedItem } from '@/features/chat/components/RelatedItem';

interface RelatedItemGroupProps {
  references: readonly Reference[];
  /** 원문을 연 저장물 id */
  onOpen: (savedItemId: number) => void;
}

export function RelatedItemGroup({
  references,
  onOpen,
}: RelatedItemGroupProps) {
  return (
    <ul className="flex flex-col gap-8">
      {references.map((reference) => (
        <li key={reference.savedItemId}>
          <RelatedItem reference={reference} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
