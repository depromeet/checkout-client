'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { leaveItemDetail } from '@/features/collection/utils';
import { removeCollectionItem } from '@/lib/query/collection-cache';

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
  // 그려질 때 목록 · 현황 캐시에서 빼고 돌아간다. 돌아가기는 뒤로 가기일 수 있어 두 번 돌면 두 칸 물러나므로,
  // 한 박자 미루고 정리 함수에서 취소해 StrictMode 이중 실행에도 한 번만 떠난다(숨겼다 다시 보이면 다시 떠난다)
  useEffect(() => {
    removeCollectionItem(client, itemId);
    const task = window.setTimeout(() => leaveItemDetail(router, backHref), 0);
    return () => window.clearTimeout(task);
  }, [backHref, client, itemId, router]);

  return <div aria-busy="true" />;
}
