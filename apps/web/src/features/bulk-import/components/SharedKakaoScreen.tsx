'use client';

/**
 * 앱이 공유받은 카카오톡 대화에서 링크를 찾아 고르는 화면 (IMPORT-08, #517). 앱 셸이 이 주소를 연다.
 * 파일은 앱이 들고 있어 새로고침해도 이어진다. 여기서 [다른 파일 고르기]를 하면 고른 파일로 바뀐다.
 * 외부 AI 전송 동의를 철회했으면 읽기 전에 먼저 묻는다(`SharedFileConsent`).
 * 공유받지 못하는 곳(브라우저 · 옛 앱)에서 주소로 바로 들어오면 이어 갈 것이 없어 컬렉션으로 보낸다 — `BulkImportScreen` 과 같다.
 */
import { redirect } from 'next/navigation';
import { useSyncExternalStore } from 'react';

import { useQuery } from '@tanstack/react-query';

import { ExportFileProgress } from '@/features/bulk-import/components/ExportFileProgress';
import { useExportFile } from '@/features/bulk-import/components/ExportFileProvider';
import { SharedFileConsent } from '@/features/bulk-import/components/SharedFileConsent';
import type { ExportFile } from '@/features/bulk-import/export-file';
import {
  canReceiveSharedFile,
  deleteSharedFile,
} from '@/features/bulk-import/shared-file';
import { useLeaveImport } from '@/features/bulk-import/useLeaveImport';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { ROUTES } from '@/lib/routes';

// 고른 파일의 `id` 는 1부터라 겹치지 않는다
const SHARED_FILE: ExportFile = { id: 0, source: 'KAKAO_TALK', file: 'shared' };

// 앱인지는 바뀌지 않아 들을 것이 없다. 서버는 알 수 없어 비워 둔다
const subscribe = () => () => {};
const readCanReceive = () => canReceiveSharedFile(window.navigator.userAgent);
const readServerCanReceive = () => null;

export function SharedKakaoScreen() {
  const leave = useLeaveImport();
  const { exportFile } = useExportFile();
  const canReceive = useSyncExternalStore(
    subscribe,
    readCanReceive,
    readServerCanReceive,
  );

  // 화면 입구(`MemberGate`)가 받아 둔 내 정보를 읽기만 한다(C-17 예외)
  const me = useQuery(memberQueries.me());

  if (canReceive === null) return null;
  if (!canReceive) redirect(ROUTES.collection);
  // 동의했는지 알기 전에는 파일을 읽지 않는다
  if (me.data === undefined) return null;
  if (isAiConsentWithdrawn(me.data))
    return (
      <SharedFileConsent
        onDecline={() => {
          deleteSharedFile();
          leave();
        }}
      />
    );
  const current = exportFile === null ? SHARED_FILE : exportFile;
  // 다른 파일을 고르면 필터 · 확인 창을 처음부터 시작한다
  return (
    <ExportFileProgress key={current.id} exportFile={current} onLeave={leave} />
  );
}
