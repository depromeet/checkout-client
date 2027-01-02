'use client';

/**
 * 상세의 메모 · 카테고리 토스트. 되살릴 수 있으면 시안 메모 삭제 토스트(4005:22089)처럼 아이콘 없는 스낵바 [실행취소] 를 붙인다.
 * 자리 · 시간 · 모션은 `FloatingToast` (시안 Toast 공통 규칙). [실행취소]를 누르면 되살리고 바로 닫는다
 */
import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { SNACKBAR_DURATION_MS } from '@/components/toast/ToastMotion';
import type { DetailToast } from '@/features/collection/utils';

const UNDO_LABEL = '실행취소';

interface CollectionDetailToastProps {
  toast: DetailToast;
  onDone: () => void;
}

export function CollectionDetailToast({
  toast: { message, status, undo },
  onDone,
}: CollectionDetailToastProps) {
  const handleUndo = () => {
    if (undo !== null) undo();
    onDone();
  };

  return (
    <FloatingToast
      onDone={onDone}
      durationMs={undo === null ? undefined : SNACKBAR_DURATION_MS}
    >
      {undo === null ? (
        <Toast status={status}>{message}</Toast>
      ) : (
        <Toast
          variant="snackbar"
          status={status}
          icon={null}
          actionLabel={UNDO_LABEL}
          onAction={handleUndo}
          // 자리는 누름을 통과시키고, [실행취소]가 있는 스낵바만 누를 수 있게 한다
          className="pointer-events-auto"
        >
          {message}
        </Toast>
      )}
    </FloatingToast>
  );
}
