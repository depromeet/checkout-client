import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionList } from '@/features/collection/components/CollectionList';
import { CollectionListHeader } from '@/features/collection/components/CollectionListHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import type { ItemFilter } from '@/lib/api/get-items.schema';

export function CollectionListScreen({ filter }: { filter: ItemFilter }) {
  return (
    <>
      <CollectionListHeader filter={filter} />
      {/* 눌러 들어오면 목록 조회를 기다린다 — 그동안 빈 자리 대신 상세와 같은 로딩을 보인다(#229) */}
      <CollectionQueryBoundary fallback={<LoadingStatus />}>
        <CollectionList filter={filter} />
      </CollectionQueryBoundary>
    </>
  );
}
