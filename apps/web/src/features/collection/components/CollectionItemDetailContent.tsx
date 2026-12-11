import { type ComponentProps, type ReactNode, useId } from 'react';

import { Badge } from '@/components/badge/Badge';
import { Cta } from '@/components/cta/Cta';
import { CollectionItemCategory } from '@/features/collection/components/CollectionItemCategory';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { CollectionItemMemo } from '@/features/collection/components/CollectionItemMemo';
import { CollectionItemReclassify } from '@/features/collection/components/CollectionItemReclassify';
import { CollectionOriginalLink } from '@/features/collection/components/CollectionOriginalLink';
import {
  type DetailBadge,
  type DetailToast,
  detailBadge,
  detailTitle,
  isOrganizing,
} from '@/features/collection/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import { cn } from '@/lib/cn';
import { formatKoreaDate } from '@/lib/korea-date';

/**
 * 제목 위 배지 — 시안 Badge Large · Tonal. 미확인은 Primary(3654:115812),
 * 정리 전 Neutral · 정리 중 Secondary(4056:22757 · 4056:22833 — 가져오기 카드 칩 `ImportCard` 와 같은 색)
 */
const BADGE: Record<
  DetailBadge,
  { label: string; color: ComponentProps<typeof Badge>['color'] }
> = {
  PENDING: { label: '정리 전', color: 'neutral' },
  PROCESSING: { label: '정리 중', color: 'secondary' },
  UNCONFIRMED: { label: '미확인', color: 'primary' },
};

interface CollectionItemDetailContentProps {
  item: ItemDetail;
  media: ReactNode;
  /** 인스타그램 · X 게시물 임베드를 불러오지 못했다 — 안내 상자에 실패 줄을 보인다 */
  embedFailed: boolean;
  openingOriginal: boolean;
  onOpenOriginal: () => void;
  /** 외부 AI 전송 동의를 철회했나 — 메모 · 카테고리 · [다시 정리하기]를 막는다 (COMMON-03) */
  consentWithdrawn: boolean;
  /** 막은 버튼을 눌렀거나 서버가 동의 없음(403)으로 막았을 때 — 안내 창 */
  onConsentRequired: () => void;
  /** 메모 · 카테고리 결과 토스트 */
  onNotify: (toast: DetailToast) => void;
}

/**
 * 저장물 상세 본문 (시안 "재분류 진행 중" 등 콘텐츠 상세 — Content Detail Template/Captured).
 * 미디어 · 플랫폼 · 제목 · 담은 날 → 굵은 띠 → 카테고리 · 메모 · 재분류 안내, [원문 보기]는 화면 아래에 붙는다.
 * 정리 전 · 정리 중(시안 4056:22757 · 4056:22833)은 미디어 없이 상태 칩과 안내 한 줄, 메모 아래 재분류 칸이 없다(#269).
 * ⚠️ 시안 우선: PRD 4-1(12/9)은 상세에 정리 전 · 정리 중 화면 상태가 없다 — 시안(12/10)을 따른다
 * 카테고리 고르기(›)는 `CollectionItemCategory`, 메모 쓰기 · 고치기 · 지우기는 `CollectionItemMemo`.
 */
export function CollectionItemDetailContent({
  item,
  media,
  embedFailed,
  openingOriginal,
  onOpenOriginal,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
}: CollectionItemDetailContentProps) {
  const titleId = useId();
  const title = detailTitle(item);
  // 미확인은 원문을 열면 바로 사라진다 (INSIGHT-04)
  const badge = detailBadge(item, item.confirmed || openingOriginal);
  const showsMedia = !isOrganizing(item);

  return (
    <>
      {showsMedia && <div className="px-20 pt-8">{media}</div>}
      <section
        className={cn('px-20 pb-16', showsMedia ? 'pt-24' : 'pt-16')}
        aria-labelledby={titleId}
      >
        <div className="flex items-center justify-between gap-12 typo-caption-1-regular">
          <span className="text-gray-500">{item.platformName}</span>
          <span aria-live="polite">
            {badge === null ? null : (
              <Badge size="large" variant="tonal" color={BADGE[badge].color}>
                {BADGE[badge].label}
              </Badge>
            )}
          </span>
        </div>
        <h1
          id={titleId}
          className="mt-8 typo-heading-1-bold wrap-anywhere text-gray-900"
        >
          {title}
        </h1>
        <time
          dateTime={item.savedAt}
          className="mt-8 block typo-label-1-normal-regular text-gray-500"
        >
          {formatKoreaDate(item.savedAt)}에 담았어요.
        </time>
        <CollectionItemDetailStatus
          item={item}
          embedFailed={embedFailed}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
        />
      </section>
      <div className="border-t-8 border-gray-50 px-20 pb-24">
        <CollectionItemCategory
          item={item}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
          onNotify={onNotify}
        />
        <CollectionItemMemo
          item={item}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
          onNotify={onNotify}
        />
        <CollectionItemReclassify
          item={item}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
        />
      </div>
      {/* 키보드가 열린 동안(메모 쓰기)은 하단 탭처럼 숨긴다 — 키보드 위 좁은 칸을 [원문 보기]가 덮지 않게(#220) */}
      <Cta
        safeArea
        data-bottom-bar
        className="sticky bottom-0 mt-auto in-data-keyboard-open:hidden"
      >
        <CollectionOriginalLink
          url={item.originalUrl}
          onOpen={onOpenOriginal}
        />
      </Cta>
    </>
  );
}
