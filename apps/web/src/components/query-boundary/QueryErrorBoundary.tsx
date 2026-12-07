'use client';

/**
 * 조회 실패 경계 — 그 영역 안에 실패 문구와 [다시 시도하기]를 띄운다(C-63). `QueryBoundary` 가 쓴다.
 * 모양은 화면 입구의 실패 모양(가운데 문구 + 외곽선 버튼)을 따른다. 시안에 조회 실패 모양이 없다.
 * 조회 실패(`ApiError`)만 받는다 — 문구는 서버 · 연결 실패마다 `ApiError` 가 이미 사용자 말로 갖고 있다.
 * 그 밖의 오류(그리기 버그 등)는 다시 던져 라우트의 `error.tsx` 가 받게 한다 — 예상 못 한 오류의 마지막 안전망.
 */
import { catchError, type ErrorInfo } from 'next/error';

import { Button } from '@/components/button/Button';
import { ApiError } from '@/lib/api/api-error';

interface QueryErrorFallbackProps {
  /** 실패한 쿼리를 다시 받게 표시한다 — `QueryErrorResetBoundary` 의 `reset` */
  onReset: () => void;
}

function QueryErrorFallback(
  { onReset }: QueryErrorFallbackProps,
  { error, reset }: ErrorInfo,
) {
  if (!(error instanceof ApiError)) throw error;

  // 쿼리의 실패 표시를 먼저 지워야 다시 그릴 때 실패를 그대로 다시 던지지 않고 새로 받는다
  const handleRetry = () => {
    onReset();
    reset();
  };

  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-12 px-20 py-16">
      <p
        role="alert"
        className="typo-body-2-normal-medium text-foreground-negative-primary"
      >
        {error.message}
      </p>
      <Button variant="outlined" size="medium" onClick={handleRetry}>
        다시 시도하기
      </Button>
    </div>
  );
}

export const QueryErrorBoundary = catchError(QueryErrorFallback);
