/**
 * 화면 입구 그리기 — 할 일(`MemberGateState`)대로 안쪽 화면을 보이거나 가리고, 실패면 문구와 [다시 시도하기]를 띄운다.
 * 확인 전에도 안쪽은 그리되 가려 둔다 — 빼 버리면 Next 의 instant 검사가 "그리지 않은 화면"으로 개발 오류를 띄운다.
 */
import type { ReactNode } from 'react';

import { Button } from '@/components/button/Button';
import type { MemberGateState } from '@/features/member/utils';

interface MemberGateViewProps {
  state: MemberGateState;
  /** 실패 문구 — `failed` 일 때만 보인다 */
  errorMessage: string | null;
  /** 다시 받는 중이면 [다시 시도하기]를 잠근다 */
  isRetrying: boolean;
  onRetry: () => void;
  children: ReactNode;
}

export function MemberGateView({
  state,
  errorMessage,
  isRetrying,
  onRetry,
  children,
}: MemberGateViewProps) {
  const isReady = state === 'ready';

  return (
    <>
      {state === 'failed' && (
        <div className="flex flex-1 flex-col items-center justify-center gap-12 px-20">
          <p
            role="alert"
            className="typo-body-2-normal-medium text-foreground-negative-primary"
          >
            {errorMessage}
          </p>
          <Button
            variant="outlined"
            size="medium"
            disabled={isRetrying}
            onClick={onRetry}
          >
            다시 시도하기
          </Button>
        </div>
      )}
      {/* Tailwind 기본 스타일의 `[hidden]` 은 !important 로 숨겨 `contents` 보다 앞선다 */}
      <div hidden={!isReady} aria-busy={!isReady} className="contents">
        {children}
      </div>
    </>
  );
}
