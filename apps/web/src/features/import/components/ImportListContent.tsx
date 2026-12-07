/**
 * 정리 상태 목록 하나(전체 · 미분류)를 받은 카드로 그린다 — 시안 `IMPORT-04 정리 현황 · 전체 / 미분류 · 빈 목록`.
 * 받은 값만 그리고 서버는 부르지 않는다 — 부르는 일은 `ImportList` 가 한다. 상태별 모양은 스토리로 본다.
 * 미분류 목록에는 위에 안내 한 줄을 둔다(시안). 비었으면 목록마다 다른 빈 안내를 보인다.
 * ⚠️ 임시: 미분류 안내 바탕(옅은 노랑)은 토큰에 같은 색이 없어 `surface-cautionary-primary` 로 그린다.
 */
import { CheckThickIcon } from '@/components/icons/CheckThickIcon';
import type { ImportFilter } from '@/features/import/api/get-import-items.schema';
import type { ImportCard as ImportCardData } from '@/features/import/api/import-card.schema';
import { ImportCard } from '@/features/import/components/ImportCard';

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

interface ImportListContentProps {
  filter: ImportFilter;
  cards: ImportCardData[];
  /** 정리 시작 시점("3분 전")을 셀 시각 — 목록을 받은 시각 */
  now: number;
  /** 다음 쪽이 남았으면 비어 보여도 빈 안내를 띄우지 않는다 */
  hasMore: boolean;
  onRetry: (itemId: number) => void;
}

export function ImportListContent({
  filter,
  cards,
  now,
  hasMore,
  onRetry,
}: ImportListContentProps) {
  if (cards.length === 0 && !hasMore)
    return <EmptyImportList filter={filter} />;

  return (
    <div className="flex flex-col gap-16">
      {filter === 'UNCLASSIFIED' && (
        <p className="rounded-8 bg-surface-cautionary-primary px-16 py-10 typo-label-1-normal-medium text-gray-700">
          메모를 남기거나 카테고리를 직접 고를 수 있어요.
        </p>
      )}
      <ul className="flex flex-col gap-16">
        {cards.map((card) => (
          <li key={card.itemId}>
            <ImportCard
              card={card}
              now={now}
              onRetry={() => onRetry(card.itemId)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface EmptyImportListProps {
  filter: ImportFilter;
}

function EmptyImportList({ filter }: EmptyImportListProps) {
  const { title, description } = EMPTY_COPY[filter];
  return (
    <div className="flex flex-col items-center gap-12 py-40 text-center">
      <span className="flex size-dimension-48 items-center justify-center rounded-full bg-white">
        <CheckThickIcon className="size-dimension-20 text-gray-900" />
      </span>
      <div className="flex flex-col gap-4">
        <p className="typo-body-1-normal-bold text-gray-900">{title}</p>
        <p className="typo-caption-1-regular text-gray-400">{description}</p>
      </div>
    </div>
  );
}
