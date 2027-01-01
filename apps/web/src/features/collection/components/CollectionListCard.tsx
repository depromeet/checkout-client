/**
 * 새 목록의 저장물 카드 (INSIGHT-04, 시안 5804:27954). 정리가 끝난 것만 상세로 간다 —
 * 정리 중이면 누를 때 알리고, 동의를 철회해 정리가 멈춘 것은 누를 수 없다 (PRD 4-1 · COMMON-03).
 */
import Link from 'next/link';

import { Badge } from '@/components/badge/Badge';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionListCardThumbnail } from '@/features/collection/components/CollectionListCardThumbnail';
import {
  hasMemo,
  listCardStatus,
  listCardTitle,
  savedAgoLabel,
} from '@/features/collection/utils';
import type { ListCard } from '@/lib/api/get-items.schema';
import { cn } from '@/lib/cn';
import { type CollectionItemSource, collectionItemRoute } from '@/lib/routes';

interface CollectionListCardProps {
  item: ListCard;
  source: CollectionItemSource;
  now: Date;
  isConsentWithdrawn: boolean;
  /** 정리 중인 카드를 눌렀다 — 화면이 "정리가 끝나면 볼 수 있어요." 를 띄운다 */
  onOrganizingPress: () => void;
}

/** 정리가 끝나지 않은 카드는 카테고리 · 저장 시점 대신 이것을 보인다 */
const UNFINISHED_BADGE = {
  ORGANIZING: { label: '정리 중', color: 'primary' },
  STOPPED: { label: '정리 멈춤', color: 'neutral' },
} as const;

const BODY_CLASS =
  'flex min-w-0 flex-1 items-start gap-14 py-16 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900';

export function CollectionListCard({
  item,
  source,
  now,
  isConsentWithdrawn,
  onOrganizingPress,
}: CollectionListCardProps) {
  const status = listCardStatus(item, isConsentWithdrawn);
  const isReady = status === 'READY';

  const body = (
    <>
      <CollectionListCardThumbnail item={item} isReady={isReady} />
      <span className="flex min-w-0 flex-1 flex-col gap-6 py-2">
        <span
          className={cn(
            'line-clamp-2 typo-label-1-normal-bold wrap-anywhere',
            isReady ? 'text-gray-900' : 'text-gray-400',
          )}
        >
          {listCardTitle(item)}
        </span>
        <span className="flex flex-wrap gap-4">
          {status === 'READY' ? (
            <>
              {item.category !== null && (
                <Badge variant="tonal">{item.category.name}</Badge>
              )}
              <Badge variant="tonal">
                <time dateTime={item.savedAt}>
                  {savedAgoLabel(item.savedAt, now)}
                </time>
              </Badge>
              {hasMemo(item) && (
                <Badge variant="tonal" color="secondary">
                  메모
                </Badge>
              )}
            </>
          ) : (
            <Badge variant="tonal" color={UNFINISHED_BADGE[status].color}>
              {UNFINISHED_BADGE[status].label}
            </Badge>
          )}
        </span>
      </span>
    </>
  );

  return (
    <div className="flex items-start gap-6">
      {status === 'READY' && (
        <Link
          href={collectionItemRoute(item.itemId, source)}
          className={BODY_CLASS}
        >
          {body}
        </Link>
      )}
      {status === 'ORGANIZING' && (
        <button
          type="button"
          onClick={onOrganizingPress}
          className={BODY_CLASS}
        >
          {body}
        </button>
      )}
      {status === 'STOPPED' && <div className={BODY_CLASS}>{body}</div>}
      {/* 북마크 그림이 제목 첫 줄 가운데에 오게 — 버튼 40, 제목 첫 줄 가운데는 위에서 28 */}
      <div className="pt-8">
        <CollectionBookmarkButton
          itemId={item.itemId}
          bookmarked={item.bookmarked}
          placement="card"
        />
      </div>
    </div>
  );
}
