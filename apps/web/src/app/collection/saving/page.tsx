import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import { isProductionDeploy } from '@/lib/env';

// 한 번에 담는 중 · 결과 (IMPORT-08 · 09). [다른 이미지 고르기] · [다른 파일 고르기]가 사진첩 · 가져올 곳을 열 수 있게 담기 메뉴로 감싼다.
export default function CollectionSavingPage() {
  return (
    <CollectionAddMenu
      hideApp={isProductionDeploy()}
      hideImage={isProductionDeploy()}
    >
      <ImportBatchScreen />
    </CollectionAddMenu>
  );
}
