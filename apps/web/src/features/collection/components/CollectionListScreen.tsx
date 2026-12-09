import { CollectionList } from '@/features/collection/components/CollectionList';
import { CollectionListHeader } from '@/features/collection/components/CollectionListHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import type { ItemFilter } from '@/lib/api/get-items.schema';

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
