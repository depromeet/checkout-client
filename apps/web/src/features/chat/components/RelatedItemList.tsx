/**
 * 답변 아래 관련 저장물 — 답변에 쓴 것만 받은 순서대로 (CHAT-02, 시안 2798:19777). 카드 사이 8.
 * 링크는 누르면 원문을 새 탭으로 열고 원문 열기(S-4)를 보낸다. 이미지는 상세를 연다. 한 칸은 RelatedItem.
 */
import { useOpenOriginal } from '@/features/chat/chat-queries';
import { RelatedItem } from '@/features/chat/components/RelatedItem';
import type { Reference } from '@/lib/api/chat-message.schema';

interface RelatedItemListProps {
  /** 이 저장물들을 보여 준 답변의 id — 원문 열기 · 상세 조회 기록에 함께 보낸다 */
  messageId: number;
  /** 답변에 쓴 저장물 — 거르는 것은 AnswerDone 이 한다 */
  references: readonly Reference[];
}

export function RelatedItemList({
  messageId,
  references,
}: RelatedItemListProps) {
  const { mutate: openOriginal } = useOpenOriginal();
  const handleOpen = (savedItemId: number) =>
    openOriginal({ savedItemId, messageId });

  return (
    <ul className="flex w-full flex-col gap-8">
      {references.map((reference) => (
        <li key={reference.savedItemId}>
          <RelatedItem
            messageId={messageId}
            reference={reference}
            onOpen={handleOpen}
          />
        </li>
      ))}
    </ul>
  );
}
