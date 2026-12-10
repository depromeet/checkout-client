/**
 * 관련 저장물 한 칸 — 시안 `Source Card`(2798:19777 · 2798:19792 · 3009:20155): 안쪽 10/16 · 사이 12 · 모서리 12 · 바탕 gray-0 ·
 * 제목 `Body 1/Normal - Medium` gray-900 · 저장일과 사이 2 · 오른쪽 `arrow-square-out` 20 gray-300. 메모만 있으면 제목 앞 8 에 Badge Large · Tonal · Secondary.
 * 누르면 원문을 새 탭으로 열고 원문 열기(S-4)를 보낸다 — 주소는 `http(s):` 만 링크로 그린다 (C-53). 삭제된 저장물은 "삭제된 정보예요." gray-400 · 링크 없음.
 */
import { Badge } from '@/components/badge/Badge';
import { ArrowSquareOutIcon } from '@/components/icons/ArrowSquareOutIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { SavedDate } from '@/features/chat/components/SavedDate';
import type { Reference } from '@/lib/api/chat-message.schema';
import { toSafeExternalUrl } from '@/lib/safe-url';

interface RelatedItemProps {
  reference: Reference;
  /** 원문을 연 저장물 id */
  onOpen: (savedItemId: number) => void;
}

const ITEM_CLASS =
  'flex items-center gap-12 rounded-12 bg-gray-0 px-16 py-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900';

export function RelatedItem({ reference, onOpen }: RelatedItemProps) {
  if (reference.deleted)
    return (
      <div className={ITEM_CLASS}>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="typo-body-1-normal-medium text-gray-400">
            {CHAT_COPY.deletedItem}
          </span>
          <SavedDate savedAt={reference.savedAt} />
        </div>
      </div>
    );

  const href = toSafeExternalUrl(reference.originalUrl);
  const body = (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="flex items-center gap-8">
        {reference.memoOnly && (
          <Badge size="large" variant="tonal" color="secondary">
            {CHAT_COPY.memoBadge}
          </Badge>
        )}
        <span className="truncate typo-body-1-normal-medium text-gray-900">
          {reference.title ?? reference.originalUrl}
        </span>
      </span>
      <SavedDate savedAt={reference.savedAt} />
    </div>
  );

  // 열 수 없는 주소면 링크 없이 제목만 — 누를 곳처럼 보이지 않게 링크 아이콘도 뺀다
  if (href === null) return <div className={ITEM_CLASS}>{body}</div>;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={ITEM_CLASS}
      // 새 탭은 링크가 연다 — 그 뒤에 보낸다 (스펙 S-4)
      onClick={() => onOpen(reference.savedItemId)}
    >
      {body}
      <ArrowSquareOutIcon className="size-dimension-20 shrink-0 text-gray-300" />
    </a>
  );
}
