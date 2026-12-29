import { Suspense } from 'react';

import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';

// 여러 장 담는 중 (IMPORT-09). Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다
export default function CollectionSavingPage() {
  return (
    <Suspense fallback={<div aria-busy="true" />}>
      <ImportBatchScreen />
    </Suspense>
  );
}
