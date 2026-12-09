'use client';

import type { ReactNode } from 'react';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

interface CollectionQueryBoundaryProps {
  children: ReactNode;
  errorLayout?: 'inline' | 'centered';
}

export function CollectionQueryBoundary({
  children,
  errorLayout = 'inline',
}: CollectionQueryBoundaryProps) {
  return (
    <QueryBoundary
      fallback={<div aria-busy="true" className="flex-1" />}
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
