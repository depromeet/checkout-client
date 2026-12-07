'use client';

/**
 * 조회 영역의 로딩 · 실패 경계(C-63) — 안에서는 `useSuspenseQuery` 로 성공 화면만 그린다(C-17).
 * 두는 곳은 부르는 쪽(보통 `page.tsx`). 제목 · 뒤로가기 · 하단 탭처럼 늘 보여야 하는 틀은 밖에 둔다.
 * 안은 브라우저에서만 그린다 — 액세스 토큰이 브라우저에만 있어(결정 기록 0011) 서버에서 조회하면 401 이 난다.
 * 서버 렌더와 브라우저의 첫 그리기는 `fallback` 이라 둘이 어긋나지 않는다.
 */
import type { ReactNode } from 'react';
import { Suspense, useSyncExternalStore } from 'react';

import { QueryErrorResetBoundary } from '@tanstack/react-query';

import {
  QueryErrorBoundary,
  type QueryErrorRenderer,
} from '@/components/query-boundary/QueryErrorBoundary';

// 구독할 바깥 값이 없다 — 서버 · 브라우저 스냅숏 차이만 쓴다
const subscribe = () => () => {};

interface QueryBoundaryProps {
  /** 불러오는 동안 그 영역 자리를 지키는 모양 */
  fallback: ReactNode;
  /** 조회에 실패했을 때 보여 줄 화면과 경계가 제공하는 재시도 동작 */
  renderError?: QueryErrorRenderer;
  children: ReactNode;
}

export function QueryBoundary({
  fallback,
  renderError,
  children,
}: QueryBoundaryProps) {
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <QueryErrorResetBoundary>
      {({ reset }) => (
        <QueryErrorBoundary onReset={reset} renderError={renderError}>
          <Suspense fallback={fallback}>
            {isBrowser ? children : fallback}
          </Suspense>
        </QueryErrorBoundary>
      )}
    </QueryErrorResetBoundary>
  );
}
