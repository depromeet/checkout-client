'use client';

/**
 * 한 번에 담는 중 · 결과 화면 — 시안 `IMPORT-09 · 한 번에 가져오기`(5221:13618 · 7123:13583 · 5315:10762) · 링크(4865:31773), PRD IMPORT-08 · 09.
 * 준비하고 올리는 동안과 못 담은 것은 이 기기만 알아 뮤테이션 캐시에서(`useBatchSaving`), 담은 뒤의 진행은 서버(I-8)에서 읽는다 —
 * 새로고침했거나 다른 기기에서 담았어도 진행을 보인다. 다 끝나면 같은 자리에서 결과로 바뀐다.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { useCollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';
import { ImagesOverLimit } from '@/features/import/components/ImagesOverLimit';
import { ImportBatchFailure } from '@/features/import/components/ImportBatchFailure';
import { ImportBatchHeader } from '@/features/import/components/ImportBatchHeader';
import { ImportBatchProgress } from '@/features/import/components/ImportBatchProgress';
import { NothingNewToSave } from '@/features/import/components/NothingNewToSave';
import { SavingProgress } from '@/features/import/components/SavingProgress';
import { useBatchSaving } from '@/features/import/import-queries';
import {
  imagesExcludedMessage,
  percentLabel,
  preparingLabel,
} from '@/features/import/utils';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

export function ImportBatchScreen() {
  const router = useRouter();
  const saving = useBatchSaving();
  // 담을 수 없어 뺀 장수를 이미 알린 담기 — 담기마다 한 번만 알린다
  const [noticedAt, setNoticedAt] = useState<number | null>(null);
  const rejectedCount =
    saving === null || saving.submittedAt === noticedAt
      ? 0
      : saving.rejectedCount;
  const addMenu = useCollectionAddMenu();
  const handleDismissNotice = () => {
    if (saving !== null) setNoticedAt(saving.submittedAt);
  };
  const handleLeave = () => goBackOrReplace(router, ROUTES.collection);

  const renderContent = () => {
    if (saving !== null && saving.kind === 'preparing')
      return (
        <>
          <ImportBatchHeader onBack={handleLeave} />
          <SavingProgress
            type="IMAGE"
            count={saving.totalCount}
            duplicateCount={0}
            percent={Math.floor(
              (saving.preparedCount * 100) / saving.totalCount,
            )}
            progressLabel={preparingLabel(
              saving.preparedCount,
              saving.totalCount,
            )}
            onLeave={handleLeave}
          />
        </>
      );
    if (saving !== null && saving.kind === 'overLimit')
      return (
        <ImagesOverLimit
          previews={saving.previews}
          images={saving.images}
          limit={saving.limit}
          rejectedCount={rejectedCount}
          onRejectedNoticeDone={handleDismissNotice}
          onLeave={handleLeave}
        />
      );
    if (saving !== null && saving.kind === 'uploading')
      return (
        <>
          <ImportBatchHeader onBack={handleLeave} />
          {/* ⚠️ 임시: 올리는 동안의 화면은 시안이 없어 담는 중 화면을 0% 로 보인다 — 디자인 확인 필요 */}
          <SavingProgress
            type={saving.type}
            count={saving.count}
            duplicateCount={saving.duplicateCount}
            percent={0}
            progressLabel={percentLabel(0)}
            onLeave={handleLeave}
          />
        </>
      );
    if (
      saving !== null &&
      (saving.kind === 'failed' || saving.kind === 'allRejected')
    )
      return (
        <ImportBatchFailure
          type={saving.kind === 'failed' ? saving.type : 'IMAGE'}
          count={saving.count}
          canRetry={saving.kind === 'failed'}
          onClose={handleLeave}
        />
      );
    if (saving !== null && saving.kind === 'allDuplicate')
      return (
        <>
          <ImportBatchHeader onBack={handleLeave} />
          <NothingNewToSave
            type={saving.type}
            onClose={handleLeave}
            onPickAgain={
              saving.type === 'IMAGE' ? addMenu.pickImage : addMenu.pickSource
            }
          />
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
            <CollectionLoadError onRetry={retry} />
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
      {/* 제외 화면은 화면을 덮어 그 안에서 알린다 */}
      {rejectedCount > 0 && saving !== null && saving.kind !== 'overLimit' && (
        <FloatingToast onDone={handleDismissNotice}>
          <Toast status="negative">
            {imagesExcludedMessage(rejectedCount)}
          </Toast>
        </FloatingToast>
      )}
    </>
  );
}
