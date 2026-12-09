import { type ReactNode, useId } from 'react';

import { Badge } from '@/components/badge/Badge';
import { Cta } from '@/components/cta/Cta';
import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { CollectionItemReclassify } from '@/features/collection/components/CollectionItemReclassify';
import { CollectionOriginalLink } from '@/features/collection/components/CollectionOriginalLink';
import { formatKoreaDate } from '@/lib/korea-date';

interface CollectionItemDetailContentProps {
  item: ItemDetail;
  media: ReactNode;
  /** 인스타그램 · X 게시물 임베드를 불러오지 못했다 — 안내 상자에 실패 줄을 보인다 */
  embedFailed: boolean;
  openingOriginal: boolean;
  onOpenOriginal: () => void;
}

/**
 * 저장물 상세 본문 (시안 "재분류 진행 중" 등 콘텐츠 상세 — Content Detail Template/Captured).
 * 미디어 · 플랫폼 · 제목 · 담은 날 → 굵은 띠 → 카테고리 · 메모 · 재분류 안내, [원문 보기]는 화면 아래에 붙는다.
 * 카테고리 고르기(›) · 메모 편집(휴지통 · 글자 수) · ⋯ 메뉴는 그 기능과 함께 붙인다.
 */
export function CollectionItemDetailContent({
  item,
  media,
  embedFailed,
  openingOriginal,
  onOpenOriginal,
}: CollectionItemDetailContentProps) {
  const titleId = useId();
  const title = item.title || item.platformName;
  const confirmed = item.confirmed || openingOriginal;

  return (
    <>
      <div className="px-20 pt-8">{media}</div>
      <section className="px-20 pt-24 pb-16" aria-labelledby={titleId}>
        <div className="flex items-center justify-between gap-12 typo-caption-1-regular">
          <span className="text-gray-500">{item.platformName}</span>
          {/* 미확인 저장물에만 표시한다 (INSIGHT-04) — 원문을 열면 바로 사라진다. 시안 Badge Large · Tonal · Primary (3654:115812) */}
          <span aria-live="polite">
            {confirmed ? null : (
              <Badge size="large" variant="tonal" color="primary">
                미확인
              </Badge>
            )}
          </span>
        </div>
        <h1
          id={titleId}
          className={
            title
              ? 'mt-8 typo-heading-1-bold wrap-anywhere text-gray-900'
              : 'sr-only'
          }
        >
          {title || '저장물 상세'}
        </h1>
        <time
          dateTime={item.savedAt}
          className="mt-8 block typo-label-1-normal-regular text-gray-500"
        >
          {formatKoreaDate(item.savedAt)}에 담았어요.
        </time>
        <CollectionItemDetailStatus item={item} embedFailed={embedFailed} />
      </section>
      <div className="border-t-8 border-gray-50 px-20 pb-24">
        <dl className="flex h-dimension-56 items-center justify-between gap-12 border-b border-gray-100 typo-body-2-reading-bold">
          <dt className="shrink-0 text-gray-900">카테고리</dt>
          <dd className="truncate typo-body-2-reading-regular text-gray-500">
            {item.category === null ? '미분류' : item.category.name}
          </dd>
        </dl>
        {item.memo === null ? null : (
          <div className="pt-16">
            <h2 className="px-2 typo-body-2-reading-bold text-gray-900">
              메모
            </h2>
            <p className="mt-10 rounded-12 border border-gray-150 px-16 py-12 typo-body-1-normal-regular wrap-anywhere whitespace-pre-wrap text-gray-900">
              {item.memo}
            </p>
          </div>
        )}
        <CollectionItemReclassify item={item} />
      </div>
      <Cta safeArea data-bottom-bar className="sticky bottom-0 mt-auto">
        <CollectionOriginalLink
          url={item.originalUrl}
          onOpen={onOpenOriginal}
        />
      </Cta>
    </>
  );
}
