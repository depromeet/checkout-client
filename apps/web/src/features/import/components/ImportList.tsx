'use client';

/**
 * 정리 상태 목록 하나(전체 · 미분류) — 시안 `IMPORT-04 정리 현황 · 전체 / 미분류 · 빈 목록`.
 * 최근 저장순 카드를 쌓고, 끝에 닿으면 다음 쪽을 받는다(스펙 I-2). 바뀐 카드는 5초 확인(I-5)이 캐시를 고쳐 그대로 보인다.
 * 처음 받는 중 · 받지 못함은 부르는 쪽의 `QueryBoundary` 가 그린다(C-63). 다음 쪽을 받지 못하면 목록 아래에 같은 안내를 둔다.
 * 미분류 목록에는 위에 안내 한 줄을 둔다(시안). 비었으면 목록마다 다른 빈 안내를 보인다.
 * 외부 AI 전송 동의를 철회한 동안 [다시 정리]는 다시 정리하지 않고 `onConsentRequired` 로 알린다(PRD COMMON-03). 모르고 보냈다가 403 이 와도 같다.
 * ⚠️ 임시:
 * - 빈 안내 아이콘은 시안의 굵은 체크가 공용 아이콘에 없어 `Icon/check` 로 그린다
 */
import { useEffect, useRef } from 'react';

import {
  useSuspenseInfiniteQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

import { CheckIcon } from '@/components/icons/CheckIcon';
import { InfoIcon } from '@/components/icons/InfoIcon';
import { ImportCard } from '@/features/import/components/ImportCard';
import { ImportListLoading } from '@/features/import/components/ImportListLoading';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { importQueries } from '@/features/import/import-queries';
import { useCurrentMinute } from '@/features/import/useCurrentMinute';
import {
  memberQueries,
  useRefetchMeOnConsentBlock,
} from '@/features/member/member-queries';
import {
  isAiConsentWithdrawn,
  isConsentRequiredError,
} from '@/features/member/utils';
import type { ImportFilter } from '@/lib/api/get-import-items.schema';
import { useRetryItem } from '@/lib/query/item-queries';

interface EmptyCopy {
  title: string;
  description: string;
}

// 시안 `IMPORT-04 빈 목록 (전체) · (미분류)`
const EMPTY_COPY: Record<ImportFilter, EmptyCopy> = {
  ALL: {
    title: '정리할 정보가 없어요.',
    description: '새로 담은 정보는 여기에서 정리해 드릴게요.',
  },
  UNCLASSIFIED: {
    title: '분류할 정보가 없어요.',
    description: '카테고리가 정해지지 않은 정보는 여기에 모아둘게요.',
  },
};

interface ImportListProps {
  filter: ImportFilter;
  /** 동의를 철회해 다시 정리할 수 없을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
}

export function ImportList({ filter, onConsentRequired }: ImportListProps) {
  const {
    data,
    hasNextPage,
    isFetchingNextPage,
    isFetchNextPageError,
    fetchNextPage,
  } = useSuspenseInfiniteQuery(importQueries.items(filter));
  const retryItem = useRetryItem();
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const now = useCurrentMinute();
  const endRef = useRef<HTMLDivElement>(null);
  const cards = data.pages.flatMap((page) => page.items);
  // 다음 쪽이 남았으면 비어 보여도 빈 안내를 띄우지 않는다
  const isEmpty = cards.length === 0 && !hasNextPage;
  const { title, description } = EMPTY_COPY[filter];

  const handleRetry = (itemId: number) => {
    if (isAiConsentWithdrawn(me)) {
      onConsentRequired();
      return;
    }
    retryItem.mutate(itemId, {
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
      },
    });
  };

  // 목록 끝이 화면에 들어오면 다음 쪽을 받는다 — 화면 스크롤(브라우저 API)과 맞추는 일이라 효과에서 한다(C-18).
  // 다음 쪽을 받지 못했으면 저절로 다시 부르지 않고 [다시 불러오기]를 기다린다
  useEffect(() => {
    const end = endRef.current;
    if (end === null || !hasNextPage || isFetchNextPageError) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry !== undefined && entry.isIntersecting && !isFetchingNextPage)
        void fetchNextPage({ cancelRefetch: false });
    });
    observer.observe(end);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage]);

  return (
    <div className="flex flex-col gap-12">
      {/* 빈 목록에는 안내 줄 없이 빈 안내만 둔다 */}
      {filter === 'UNCLASSIFIED' && !isEmpty && (
        // 시안 `IMPORT-04 미분류` 의 alert — 공용 컴포넌트로 등록되지 않아 여기서 그린다
        <div className="flex gap-8 rounded-12 bg-secondary-50 px-16 py-12">
          <span className="shrink-0 pt-2">
            <InfoIcon fill className="size-dimension-20 text-secondary-500" />
          </span>
          <p className="flex-1 typo-body-2-reading-medium text-gray-600">
            메모를 남기거나 카테고리를 직접 고를 수 있어요.
          </p>
        </div>
      )}
      {isEmpty ? (
        <div className="flex flex-col items-center gap-12 py-40 text-center">
          <span className="flex size-dimension-48 items-center justify-center rounded-full bg-white">
            <CheckIcon className="size-dimension-20 text-gray-900" />
          </span>
          <div className="flex flex-col gap-4">
            <p className="typo-body-1-normal-bold text-gray-900">{title}</p>
            <p className="typo-caption-1-regular text-gray-400">
              {description}
            </p>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-12">
          {cards.map((card) => (
            <li key={card.itemId}>
              <ImportCard
                card={card}
                // 1분마다 갱신되는 지금 시각으로 센다 — 확인할 카드가 없어도 "N분 전"이 멈추지 않는다.
                // 경계(QueryBoundary) 안이라 브라우저에서만 그려져 미리 그리기에 걸리지 않는다(C-63)
                now={now}
                retrying={
                  retryItem.isPending && retryItem.variables === card.itemId
                }
                onRetry={() => handleRetry(card.itemId)}
              />
            </li>
          ))}
        </ul>
      )}
      <div ref={endRef} aria-hidden="true" />
      {isFetchNextPageError && (
        <ImportLoadError
          onRetry={() => void fetchNextPage({ cancelRefetch: false })}
        />
      )}
      {isFetchingNextPage && <ImportListLoading />}
    </div>
  );
}
