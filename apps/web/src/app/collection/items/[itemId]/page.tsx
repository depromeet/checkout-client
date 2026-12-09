import { notFound } from 'next/navigation';
import { Suspense } from 'react';

import { CollectionItemDetailScreen } from '@/features/collection/components/CollectionItemDetailScreen';
import { collectionItemNavigation } from '@/features/collection/utils';

type DetailPageProps = PageProps<'/collection/items/[itemId]'>;

export default function CollectionItemDetailPage(props: DetailPageProps) {
  return (
    <Suspense fallback={<div aria-busy="true" />}>
      <CollectionItemDetailRoute {...props} />
    </Suspense>
  );
}

async function CollectionItemDetailRoute({
  params,
  searchParams,
}: DetailPageProps) {
  const [{ itemId: segment }, { from }] = await Promise.all([
    params,
    searchParams,
  ]);
  const itemId = Number(segment);
  if (!/^[1-9]\d*$/.test(segment) || !Number.isSafeInteger(itemId)) notFound();

  const navigation = collectionItemNavigation(from);
  return (
    <CollectionItemDetailScreen
      key={itemId}
      itemId={itemId}
      navigation={navigation}
    />
  );
}
