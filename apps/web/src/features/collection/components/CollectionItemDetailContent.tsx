import { type ReactNode, useId } from 'react';

import { Badge } from '@/components/badge/Badge';
import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { CollectionOriginalLink } from '@/features/collection/components/CollectionOriginalLink';
import { formatSavedDate } from '@/features/collection/utils';

interface CollectionItemDetailContentProps {
  item: ItemDetail;
  media: ReactNode;
  openingOriginal: boolean;
  onOpenOriginal: () => void;
}

export function CollectionItemDetailContent({
  item,
  media,
  openingOriginal,
  onOpenOriginal,
}: CollectionItemDetailContentProps) {
  const titleId = useId();
  const title = item.title || item.platformName;
  const confirmed = item.confirmed || openingOriginal;

  return (
    <>
      <div className="px-20 pt-8">{media}</div>
      <section className="px-20 py-20" aria-labelledby={titleId}>
        <div className="flex items-center justify-between gap-12 typo-label-2-regular text-text-neutral">
          <span>{item.platformName}</span>
          <span aria-live="polite">
            {confirmed ? (
              '확인'
            ) : (
              <Badge variant="tonal" color="primary">
                미확인
              </Badge>
            )}
          </span>
        </div>
        <h1
          id={titleId}
          className={
            title
              ? 'mt-6 typo-title-2-bold wrap-anywhere text-text-strong'
              : 'sr-only'
          }
        >
          {title || '저장물 상세'}
        </h1>
        <time
          dateTime={item.savedAt}
          className="mt-6 block typo-label-1-normal-regular text-text-neutral"
        >
          {formatSavedDate(item.savedAt)}에 담았어요
        </time>
        <CollectionItemDetailStatus item={item} />
      </section>
      <div className="border-t-8 border-fill-pressed px-20">
        <dl className="flex justify-between gap-12 border-b border-border py-16 typo-body-2-normal-bold text-text-strong">
          <dt>카테고리</dt>
          <dd className="text-right wrap-anywhere">
            {item.category === null ? '미분류' : item.category.name}
          </dd>
        </dl>
        {item.memo === null ? null : (
          <div className="pt-16">
            <h2 className="typo-body-2-normal-bold text-text-strong">메모</h2>
            <p className="mt-8 rounded-12 bg-fill-pressed p-16 typo-body-2-reading-regular wrap-anywhere whitespace-pre-wrap text-text-strong">
              {item.memo}
            </p>
          </div>
        )}
        <div className="pt-24">
          <CollectionOriginalLink
            url={item.originalUrl}
            onOpen={onOpenOriginal}
          />
        </div>
      </div>
    </>
  );
}
