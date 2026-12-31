'use client';

/**
 * 여러 장 담는 중 · 결과 화면 — 시안 `IMPORT-09 · 한 번에 가져오기`(5221:13618 · 5315:10762), PRD IMPORT-09.
 * 올리는 동안과 못 담은 것은 이 기기만 알아 뮤테이션 캐시에서(`useImagesSaving`), 담은 뒤의 진행은 서버(I-8)에서 읽는다 —
 * 새로고침했거나 다른 기기에서 담았어도 진행을 보인다. 다 끝나면 같은 자리에서 결과로 바뀐다. 못 담았을 때의 문구는 링크 한 번에 가져오기와 같다(디자인 답변).
 */
import { useRouter, useSearchParams } from 'next/navigation';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { useCollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { ImportBatchFailure } from '@/features/import/components/ImportBatchFailure';
import { ImportBatchHeader } from '@/features/import/components/ImportBatchHeader';
import { ImportBatchProgress } from '@/features/import/components/ImportBatchProgress';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { NoNewImages } from '@/features/import/components/NoNewImages';
import { SavingProgress } from '@/features/import/components/SavingProgress';
import { useImagesSaving } from '@/features/import/import-queries';
import {
  imagesExcludedMessage,
  rejectedCountOf,
} from '@/features/import/utils';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

export function ImportBatchScreen() {
  const router = useRouter();
  const rejectedCount = rejectedCountOf(useSearchParams());
  const saving = useImagesSaving();
  const addMenu = useCollectionAddMenu();
  const handleLeave = () => goBackOrReplace(router, ROUTES.collection);

  const renderContent = () => {
    if (saving !== null && saving.kind === 'uploading')
      return (
        <>
          <ImportBatchHeader onBack={handleLeave} />
          {/* ⚠️ 임시: 올리는 동안의 화면은 시안이 없어 담는 중 화면을 0% 로 보인다 — 디자인 확인 필요 */}
          <SavingProgress
            type="IMAGE"
            count={saving.count}
            duplicateCount={saving.duplicateCount}
            percent={0}
            onLeave={handleLeave}
          />
        </>
      );
    if (saving !== null && saving.kind === 'failed')
      return <ImportBatchFailure count={saving.count} onClose={handleLeave} />;
    if (saving !== null && saving.kind === 'allDuplicate')
      return (
        <>
          <ImportBatchHeader onBack={handleLeave} />
          <NoNewImages onClose={handleLeave} onPickAgain={addMenu.pickImage} />
        </>
      );
    return (
      <QueryBoundary
        fallback={
          <>
            <ImportBatchHeader onBack={handleLeave} />
            <LoadingStatus />
          </>
        }
        renderError={({ retry }) => (
          <>
            <ImportBatchHeader onBack={handleLeave} />
            <ImportLoadError onRetry={retry} />
          </>
        )}
      >
        <ImportBatchProgress saving={saving} onLeave={handleLeave} />
      </QueryBoundary>
    );
  };

  return (
    <>
      {renderContent()}
      {rejectedCount > 0 && (
        <FloatingToast
          // 주소에서 지워 돌아왔을 때 다시 알리지 않는다
          onDone={() => router.replace(ROUTES.collectionSaving)}
        >
          <Toast status="negative">
            {imagesExcludedMessage(rejectedCount)}
          </Toast>
        </FloatingToast>
      )}
    </>
  );
}
