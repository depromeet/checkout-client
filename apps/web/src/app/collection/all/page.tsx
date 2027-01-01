import { Suspense } from 'react';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionItemsScreen } from '@/features/collection/components/CollectionItemsScreen';

// 고른 카테고리 · 탭은 화면이 주소에서 읽는다 — Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다
export default function AllCollectionItemsPage() {
  return (
    <Suspense fallback={<LoadingStatus />}>
      <CollectionItemsScreen kind="ALL" />
    </Suspense>
  );
}
