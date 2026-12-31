'use client';

import { useId, useState } from 'react';

import { Cta } from '@/components/cta/Cta';
import { CollectionImageOpenButton } from '@/features/collection/components/CollectionImageOpenButton';
import { CollectionItemCategory } from '@/features/collection/components/CollectionItemCategory';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { CollectionItemDetailStatus } from '@/features/collection/components/CollectionItemDetailStatus';
import { CollectionItemMemo } from '@/features/collection/components/CollectionItemMemo';
import { CollectionOriginalLink } from '@/features/collection/components/CollectionOriginalLink';
import { useKoreaCalendarDay } from '@/features/collection/useKoreaCalendarDay';
import {
  type DetailToast,
  detailTitle,
  savedAgoLabel,
} from '@/features/collection/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';

interface CollectionItemDetailContentProps {
  item: ItemDetail;
  onOpenOriginal: () => void;
  /** 외부 AI 전송 동의를 철회했나 — 메모 · 카테고리 · [다시 정리하기]를 막는다 (COMMON-03) */
  consentWithdrawn: boolean;
  /** 막은 버튼을 눌렀거나 서버가 동의 없음(403)으로 막았을 때 — 안내 창 */
  onConsentRequired: () => void;
  /** 메모 · 카테고리 결과와 다시 정리 요청 · 이미지 열기 실패를 알리는 토스트 */
  onNotify: (toast: DetailToast) => void;
  /** 쓰던 메모를 버리고 들어오기 전 화면으로 돌아간다 */
  onLeave: () => void;
}

/**
 * 저장물 상세 본문 (INSIGHT-05, 시안 5804:27612). 위에서부터 저장한 콘텐츠(썸네일 · 플랫폼 · 시점 · 제목 · 상태 안내 · 요약),
 * 굵은 띠 아래 내가 정리하는 것(카테고리 · 메모), 맨 아래 다음 행동([보러가기] · 이미지는 [크게 보기]) 하나다.
 */
export function CollectionItemDetailContent({
  item,
  onOpenOriginal,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
  onLeave,
}: CollectionItemDetailContentProps) {
  const titleId = useId();
  const now = useKoreaCalendarDay();
  const [memoDraft, setMemoDraft] = useState<string | null>(null);
  const isImage = item.itemType === 'IMAGE';

  return (
    <>
      <CollectionItemDetailMedia
        thumbnailUrl={item.thumbnailUrl}
        isImage={isImage}
      />
      <section className="px-20 pt-8 pb-24" aria-labelledby={titleId}>
        <p className="flex gap-4 typo-label-2-medium text-gray-500">
          {item.platformName === null ? null : (
            <>
              <span className="truncate">{item.platformName}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <time dateTime={item.savedAt} className="shrink-0">
            {savedAgoLabel(item.savedAt, now)}
          </time>
        </p>
        <h1
          id={titleId}
          className="mt-8 typo-heading-1-bold wrap-anywhere text-gray-900"
        >
          {detailTitle(item)}
        </h1>
        <div className="mt-16 flex flex-col gap-16 empty:hidden">
          <CollectionItemDetailStatus
            item={item}
            consentWithdrawn={consentWithdrawn}
            onConsentRequired={onConsentRequired}
            onNotify={onNotify}
          />
          {item.summary === null ? null : (
            <div className="flex flex-col gap-6 rounded-12 bg-gray-0 px-16 py-14">
              <h2 className="typo-label-2-bold text-gray-500">요약</h2>
              <p className="typo-body-2-reading-regular wrap-anywhere text-gray-900">
                {item.summary}
              </p>
            </div>
          )}
        </div>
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
          draft={memoDraft}
          onDraftChange={setMemoDraft}
          consentWithdrawn={consentWithdrawn}
          onConsentRequired={onConsentRequired}
          onNotify={onNotify}
          onLeave={onLeave}
        />
      </div>
      {memoDraft === null && (
        // 키보드가 열린 동안은 하단 탭처럼 숨긴다 — 키보드 위 좁은 칸을 [보러가기]가 덮지 않게(#220)
        <Cta
          safeArea
          data-bottom-bar
          className="sticky bottom-0 mt-auto in-data-keyboard-open:hidden"
        >
          {isImage ? (
            <CollectionImageOpenButton
              itemId={item.itemId}
              url={item.originalUrl}
              title={detailTitle(item)}
              onOpen={onOpenOriginal}
              onNotify={onNotify}
            />
          ) : (
            <CollectionOriginalLink
              url={item.originalUrl}
              onOpen={onOpenOriginal}
            />
          )}
        </Cta>
      )}
    </>
  );
}
