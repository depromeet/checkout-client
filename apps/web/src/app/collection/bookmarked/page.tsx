import { Suspense } from 'react';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionItemsScreen } from '@/features/collection/components/CollectionItemsScreen';

// "미확인만 보기"는 화면이 주소에서 읽는다 — Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다
export default function BookmarkedCollectionItemsPage() {
  return (
    <Suspense fallback={<LoadingStatus />}>
      <CollectionItemsScreen kind="BOOKMARKED" />
    </Suspense>
  );
}
