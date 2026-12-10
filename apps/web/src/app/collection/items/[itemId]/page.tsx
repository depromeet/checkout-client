import { Suspense } from 'react';

import { CollectionItemDetailRoute } from '@/features/collection/components/CollectionItemDetailRoute';

// 주소는 화면 쪽에서 읽는다(CollectionItemDetailRoute) — 페이지가 정적이라 목록에서 누를 때 서버를 다녀오지 않는다(#180).
// Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다(즉시 이동 때는 바로 값이 있다)
export default function CollectionItemDetailPage() {
  return (
    <Suspense fallback={<div aria-busy="true" />}>
      <CollectionItemDetailRoute />
    </Suspense>
  );
}
