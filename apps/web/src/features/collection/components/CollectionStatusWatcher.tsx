'use client';

import { usePathname } from 'next/navigation';

import { ImportStatusWatcher } from '@/features/import/components/ImportStatusWatcher';
import { ROUTES } from '@/lib/routes';

/** 현황과 두 목록 사이를 옮겨도 5초를 다시 세지 않도록 컬렉션 레이아웃에서 한 번만 구독한다. */
export function CollectionStatusWatcher() {
  const path = usePathname();
  const watchesImports =
    path === ROUTES.collection ||
    path === ROUTES.collectionAll ||
    path === ROUTES.collectionUnconfirmed;

  return watchesImports ? <ImportStatusWatcher source="collection" /> : null;
}
