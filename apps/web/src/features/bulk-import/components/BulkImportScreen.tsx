'use client';

/**
 * 파일에서 링크를 찾아 고르는 화면 (IMPORT-08). 고른 파일(`ExportFileProvider`)을 기기 안에서 읽고, 링크 주소만 서버로 보내 이미 담은 것을 가른다.
 * 파일 없이 들어오면(주소로 바로 · 새로고침) 이어 갈 것이 없어 컬렉션으로 보낸다. 파일은 브라우저에만 있어 서버에서는 정하지 않는다.
 * 파일이 정해져야 읽어 `useSuspenseQuery` 대신 `useQuery` 로 하고 단계를 틀 안에서 가른다(C-17 예외).
 */
import { redirect } from 'next/navigation';
import { useSyncExternalStore } from 'react';

import { ExportFileProgress } from '@/features/bulk-import/components/ExportFileProgress';
import { useExportFile } from '@/features/bulk-import/components/ExportFileProvider';
import { useLeaveImport } from '@/features/bulk-import/useLeaveImport';
import { ROUTES } from '@/lib/routes';

// 구독할 바깥 값이 없다 — 서버 · 브라우저 스냅숏 차이만 쓴다
const subscribe = () => () => {};

export function BulkImportScreen() {
  const leave = useLeaveImport();
  const { exportFile } = useExportFile();
  const isBrowser = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (exportFile === null) {
    if (isBrowser) redirect(ROUTES.collection);
    return null;
  }
  // 다른 파일을 고르면 필터 · 확인 창을 처음부터 시작한다
  return (
    <ExportFileProgress
      key={exportFile.id}
      exportFile={exportFile}
      onLeave={leave}
    />
  );
}
