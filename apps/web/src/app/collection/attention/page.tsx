import { Suspense } from 'react';

import { CollectionAttentionPageContent } from '@/features/collection/components/CollectionAttentionPageContent';

// Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다
export default function CollectionAttentionPage() {
  return (
    <Suspense fallback={<div aria-busy="true" />}>
      <CollectionAttentionPageContent />
    </Suspense>
  );
}
