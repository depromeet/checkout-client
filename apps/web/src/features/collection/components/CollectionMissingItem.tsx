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

  // ⚠️ C-18 예외: S-3 조회 404 는 누름도 뮤테이션도 아니라 옮길 핸들러 · 콜백이 없다.
  // 그려질 때 한 번 목록 · 현황 캐시에서 빼고 돌아간다. 두 번 돌아도 결과가 같다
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
