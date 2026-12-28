/**
 * 대시보드 맨 위 인사이트 한 줄 (INSIGHT-07, 시안 5804:26569 · 5804:28174 · 5804:28555).
 * 문장 옆 그림은 최근 썸네일 3장이고, 쓸 썸네일이 하나도 없거나 보여 줄 인사이트가 없으면 빨간 폴더다.
 */
import Image from 'next/image';

import emptyFolder from '@/assets/collection/insight-empty-folder.svg';
import type { ItemInsight } from '@/features/collection/api/get-item-insight.schema';
import { CategoryArt } from '@/features/collection/components/CategoryArt';
import { InsightFolder } from '@/features/collection/components/InsightFolder';
import { formatCount, insightArt } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface InsightHeadlineProps {
  /** 보여 줄 인사이트가 없으면 null */
  insight: ItemInsight | null;
  /** 전체 저장물 개수 — 0개면 인사이트보다 0개 문구가 먼저다 */
  totalCount: number;
}

// 가장 최근 것을 가운데 앞에 둔다 — 한 장뿐이어도 저장물 그림이 가려지지 않게. 뒤 두 장을 먼저 그린다.
// ⚠️ C-56 예외: 시안 5804:26571 의 그림 자리 · 크기 · 기울기(뒤 두 장은 앞 그림의 0.8배, 10도)
const ART_SLOTS = [
  {
    order: 1,
    className:
      'top-[26px] left-[4px] h-[77px] w-[61px] origin-top-left -rotate-10',
  },
  {
    order: 2,
    className:
      'top-[23px] left-[90px] h-[77px] w-[61px] origin-top-left rotate-10',
  },
  { order: 0, className: 'top-0 left-40 h-[96px] w-[76px]' },
] as const;

export function InsightHeadline({ insight, totalCount }: InsightHeadlineProps) {
  const shown = totalCount === 0 ? null : insight;
  const art = shown === null ? [] : insightArt(shown.thumbnailUrls);

  return (
    // ⚠️ C-56 예외: 시안 5804:26569 의 높이 180px 와 그림 자리(오른쪽 25 · 빨간 폴더는 23, 바닥에 붙는다)
    <section
      aria-label="인사이트"
      className="relative h-[180px] overflow-hidden px-20 pt-12"
    >
      {shown === null ? (
        <p className="typo-headline-1-bold text-gray-900">
          {(totalCount === 0 ? NO_ITEM_LINES : NO_INSIGHT_LINES).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
      ) : (
        <>
          <p className="typo-label-1-reading-medium text-gray-500">
            최근 30일 동안
          </p>
          <p className="pt-2 typo-headline-1-bold text-gray-900">
            <span className="block">{shown.category.name} 정보를</span>{' '}
            <span className="block">{formatCount(shown.count)}개 담았어요</span>
          </p>
        </>
      )}
      {shown === null || art.length === 0 ? (
        <Image
          src={emptyFolder}
          alt=""
          width={150}
          height={88}
          className="absolute right-[23px] bottom-0"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute right-[25px] bottom-0 h-[114px] w-[153px]"
        >
          {ART_SLOTS.map(({ order, className }) => (
            <div
              key={order}
              className={cn(
                'absolute overflow-hidden rounded-6 bg-gray-100 shadow-normal-small outline-2 outline-white',
                className,
              )}
            >
              <CategoryArt
                thumbnailUrl={art.at(order) ?? null}
                categoryCode={shown.category.code}
                ratio="3:4"
                sizes="76px"
              />
            </div>
          ))}
          <InsightFolder className="absolute bottom-0 left-0 text-primary-500" />
        </div>
      )}
    </section>
  );
}

const NO_ITEM_LINES = [
  '아직 담은 정보가 없어요',
  '담으면 인사이트를 모아 드려요',
];
const NO_INSIGHT_LINES = ['정보가 더 모이면', '인사이트를 보여 드려요'];
