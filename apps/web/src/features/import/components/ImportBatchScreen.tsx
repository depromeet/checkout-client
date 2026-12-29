'use client';

/**
 * 여러 장 담는 중 화면 — 시안 `IMPORT-09 · 한 번에 가져오기`(5221:13618 · 5315:10762), PRD IMPORT-09.
 * 올리는 동안과 못 담은 것은 이 기기만 알아 뮤테이션 캐시에서(`useImagesSaving`), 담은 뒤의 진행은 서버(I-8)에서 읽는다 —
 * 새로고침했거나 다른 기기에서 담았어도 진행을 보인다. 못 담았을 때의 문구는 링크 한 번에 가져오기와 같다(디자인 답변).
 */
import { useRouter, useSearchParams } from 'next/navigation';

import { AppBar } from '@/components/app-bar/AppBar';
import { Button } from '@/components/button/Button';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { ImportBatchNotice } from '@/features/import/components/ImportBatchNotice';
import { ImportBatchProgress } from '@/features/import/components/ImportBatchProgress';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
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
  const leave = () => goBackOrReplace(router, ROUTES.collection);

  const renderContent = () => {
    if (saving !== null && saving.kind === 'uploading')
      return (
        // ⚠️ 임시: 올리는 동안의 화면은 시안이 없어 담는 중 화면을 0% 로 보인다 — 디자인 확인 필요
        <SavingProgress
          type="IMAGE"
          count={saving.count}
          duplicateCount={saving.duplicateCount}
          percent={0}
          onLeave={leave}
        />
      );
    if (saving !== null && saving.kind === 'failed')
      return (
        <ImportBatchNotice
          title="이미지를 담지 못했어요"
          description="잠시 후 다시 시도해 주세요."
          action={<Button onClick={leave}>닫기</Button>}
        />
      );
    if (saving !== null && saving.kind === 'allDuplicate')
      return (
        <ImportBatchNotice
          title="새로 담을 이미지가 없어요"
          description="모두 이미 담아두었어요."
          action={<Button onClick={leave}>컬렉션에서 확인하기</Button>}
        />
      );
    return (
      <QueryBoundary
        fallback={<LoadingStatus />}
        renderError={({ retry }) => <ImportLoadError onRetry={retry} />}
      >
        <ImportBatchProgress saving={saving} onLeave={leave} />
      </QueryBoundary>
    );
  };

  return (
    <>
      <AppBar
        leading={
          <IconButton
            variant="ghost"
            icon={CaretLeftIcon}
            aria-label="뒤로 가기"
            onClick={leave}
          />
        }
      />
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
