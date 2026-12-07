'use client';

import type { ReactNode } from 'react';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { CollectionLoadError } from '@/features/collection/components/CollectionLoadError';

export function CollectionQueryBoundary({ children }: { children: ReactNode }) {
  return (
    <QueryBoundary
      fallback={<div aria-busy="true" className="flex-1" />}
      renderError={({ retry }) => <CollectionLoadError onRetry={retry} />}
    >
      {children}
    </QueryBoundary>
  );
}
