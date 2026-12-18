'use client';

/**
 * `QueryErrorBoundary` 가 조회 실패를 받았을 때 그리는 것 — Next `catchError` 에 넘기는 함수라 둘째 인자(`ErrorInfo`)로 실패와 `reset` 을 받는다.
 * 어떤 실패를 받고 무엇을 그리는지는 `QueryErrorBoundary` 머리 설명에 있다.
 */
import type { ErrorInfo } from 'next/error';

import { Button } from '@/components/button/Button';
import type { QueryErrorRenderer } from '@/components/query-boundary/QueryErrorBoundary';
import { ApiError, SessionExpiredError } from '@/lib/api/api-error';

interface QueryErrorFallbackProps {
  /** 실패한 쿼리를 다시 받게 표시한다 — `QueryErrorResetBoundary` 의 `reset` */
  onReset: () => void;
  renderError?: QueryErrorRenderer;
}

export function QueryErrorFallback(
  { onReset, renderError }: QueryErrorFallbackProps,
  { error, reset }: ErrorInfo,
) {
  if (!(error instanceof ApiError)) throw error;

  // 쿼리의 실패 표시를 먼저 지워야 다시 그릴 때 실패를 그대로 다시 던지지 않고 새로 받는다
  const retry = () => {
    onReset();
    reset();
  };

  const renderFallback =
    renderError === undefined
      ? () => (
          <div className="flex flex-1 flex-col items-center justify-center gap-12 px-20 py-16">
            <p
              role="alert"
              className="typo-body-2-normal-medium text-foreground-negative-primary"
            >
              {error.message}
            </p>
            <Button variant="outlined" size="medium" onClick={retry}>
              다시 시도하기
            </Button>
          </div>
        )
      : () => renderError({ error, retry });

  return !(error instanceof SessionExpiredError) && renderFallback();
}
