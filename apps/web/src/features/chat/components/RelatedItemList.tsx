/**
 * 답변 아래 관련 저장물 (CHAT-02, 시안 2798:19777). 답변에 쓴 것 먼저, 사이 14, 그 밖은 "관련 자료" 아래(사이 8)에 둔다. 카드 사이 8.
 * "관련 자료" `Label 2/Medium` gray-400. 누르면 원문을 새 탭으로 열고 원문 열기(S-4)를 보낸다. 한 칸은 RelatedItem.
 */
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { useOpenOriginal } from '@/features/chat/chat-queries';
import { RelatedItemGroup } from '@/features/chat/components/RelatedItemGroup';
import { splitReferences } from '@/features/chat/utils';
import type { Reference } from '@/lib/api/chat-message.schema';

interface RelatedItemListProps {
  /** 이 저장물들을 보여 준 답변의 id — 원문 열기에 함께 보낸다 */
  messageId: number;
  references: readonly Reference[];
}

export function RelatedItemList({
  messageId,
  references,
}: RelatedItemListProps) {
  const { mutate: openOriginal } = useOpenOriginal();
  const { cited, related } = splitReferences(references);
  const handleOpen = (savedItemId: number) =>
    openOriginal({ savedItemId, messageId });

  return (
    <div className="flex w-full flex-col gap-14">
      {cited.length > 0 && (
        <RelatedItemGroup references={cited} onOpen={handleOpen} />
      )}
      {related.length > 0 && (
        <section className="flex flex-col gap-8">
          <h3 className="typo-label-2-medium text-gray-400">
            {CHAT_COPY.relatedLabel}
          </h3>
          <RelatedItemGroup references={related} onOpen={handleOpen} />
        </section>
      )}
    </div>
  );
}
