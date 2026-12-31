'use client';

import type { ReactNode } from 'react';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

interface CollectionQueryBoundaryProps {
  children: ReactNode;
  errorLayout?: 'inline' | 'centered';
  /** 기다리는 동안 — 기본은 빈 자리 */
  fallback?: ReactNode;
}

export function CollectionQueryBoundary({
  children,
  errorLayout = 'inline',
  fallback = <div aria-busy="true" className="flex-1" />,
}: CollectionQueryBoundaryProps) {
  return (
    <QueryBoundary
      fallback={fallback}
      renderError={({ retry }) =>
        errorLayout === 'centered' ? (
          <div className="flex flex-1 flex-col justify-center">
            <CollectionLoadError onRetry={retry} />
          </div>
        ) : (
          <CollectionLoadError onRetry={retry} />
        )
      }
    >
      {children}
    </QueryBoundary>
  );
}
