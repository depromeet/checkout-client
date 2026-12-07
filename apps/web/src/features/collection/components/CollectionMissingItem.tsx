'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { collectionQueries } from '@/features/collection/collection-queries';
import {
  type ItemListData,
  removeListItemAndCount,
} from '@/features/collection/utils';

interface CollectionMissingItemProps {
  itemId: number;
  backHref: string;
}

export function CollectionMissingItem({
  itemId,
  backHref,
}: CollectionMissingItemProps) {
  const router = useRouter();
  const client = useQueryClient();

  useEffect(() => {
    client.setQueriesData<ItemListData>(
      { queryKey: collectionQueries.lists },
      (data) =>
        data === undefined ? data : removeListItemAndCount(data, itemId),
    );
    client.setQueryData(collectionQueries.summary().queryKey, (data) =>
      data === undefined
        ? data
        : {
            ...data,
            recent: data.recent.filter((item) => item.itemId !== itemId),
          },
    );
    void client.invalidateQueries({
      queryKey: collectionQueries.summary().queryKey,
    });
    void client.invalidateQueries({ queryKey: collectionQueries.lists });
    router.replace(backHref);
  }, [backHref, client, itemId, router]);

  return <div aria-busy="true" />;
}
