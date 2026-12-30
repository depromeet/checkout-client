import { Suspense } from 'react';

import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import { isProductionDeploy } from '@/lib/env';

// 여러 장 담는 중 · 결과 (IMPORT-09). [다른 이미지 고르기]가 사진첩을 열 수 있게 담기 메뉴로 감싼다.
// Suspense 는 주소로 바로 들어올 때 쿼리 파라미터를 기다리는 자리다
export default function CollectionSavingPage() {
  return (
    <CollectionAddMenu hideUnfinished={isProductionDeploy()}>
      <Suspense fallback={<div aria-busy="true" />}>
        <ImportBatchScreen />
      </Suspense>
    </CollectionAddMenu>
  );
}
