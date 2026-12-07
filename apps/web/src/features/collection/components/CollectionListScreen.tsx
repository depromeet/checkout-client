import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { CollectionList } from '@/features/collection/components/CollectionList';
import { CollectionListHeader } from '@/features/collection/components/CollectionListHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';

export function CollectionListScreen({ filter }: { filter: ItemFilter }) {
  return (
    <>
      <CollectionListHeader filter={filter} />
      <CollectionQueryBoundary>
        <CollectionList filter={filter} />
      </CollectionQueryBoundary>
    </>
  );
}
