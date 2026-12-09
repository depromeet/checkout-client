'use client';

import type { ReactNode } from 'react';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import type { QueryErrorRenderer } from '@/components/query-boundary/QueryErrorBoundary';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

interface CollectionQueryBoundaryProps {
  children: ReactNode;
  errorLayout?: 'inline' | 'centered';
  /** 기본은 불러오기 실패 안내 — 상세는 404 를 따로 처리한다 */
  renderError?: QueryErrorRenderer;
}

export function CollectionQueryBoundary({
  children,
  errorLayout = 'inline',
  renderError = ({ retry }) => <CollectionLoadError onRetry={retry} />,
}: CollectionQueryBoundaryProps) {
  return (
    <QueryBoundary
      fallback={<div aria-busy="true" className="flex-1" />}
      renderError={(props) =>
        errorLayout === 'centered' ? (
          <div className="flex flex-1 flex-col justify-center">
            {renderError(props)}
          </div>
        ) : (
          renderError(props)
        )
      }
    >
      {children}
    </QueryBoundary>
  );
}
