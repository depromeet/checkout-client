'use client';

/**
 * 고른 파일 하나의 진행 — 찾는 중 → 고르기, 찾지 못하면 까닭과 [다른 파일 고르기]. 담으면 담는 중 화면(`/collection/saving`)으로 바꿔 끼운다.
 * 이미 담은 링크를 확인하지 못하면 조회 실패와 같은 모양으로 알리고 다시 시도하게 한다(시안에 없다).
 * 앱이 공유받은 파일은 나가거나 더 쓸 일이 없어지면 기기에서 지우게 한다. 그 전에는 새로고침해도 다시 읽는다(결정 기록 0038).
 */
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { AppBar } from '@/components/app-bar/AppBar';
import { Button } from '@/components/button/Button';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { bulkImportQueries } from '@/features/bulk-import/bulk-import-queries';
import { ExitImportDialog } from '@/features/bulk-import/components/ExitImportDialog';
import { ExportFileButton } from '@/features/bulk-import/components/ExportFileButton';
import { ImportNotice } from '@/features/bulk-import/components/ImportNotice';
import { LinkCheckError } from '@/features/bulk-import/components/LinkCheckError';
import { LinkFinding } from '@/features/bulk-import/components/LinkFinding';
import { LinkPicker } from '@/features/bulk-import/components/LinkPicker';
import type { ExportFile } from '@/features/bulk-import/export-file';
import { deleteSharedFile } from '@/features/bulk-import/shared-file';
import { useExitGuard } from '@/features/bulk-import/useExitGuard';
import {
  EXPORT_SOURCE_LABEL,
  exportFailureCopy,
  uniqueByUrl,
  toImportStep,
} from '@/features/bulk-import/utils';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { SavingInProgressDialog } from '@/features/import/components/SavingInProgressDialog';
import {
  savingBatchType,
  useSaveLinks,
} from '@/features/import/import-queries';
import { memberQueries } from '@/features/member/member-queries';
import { ROUTES } from '@/lib/routes';

interface ExportFileProgressProps {
  exportFile: ExportFile;
  /** 컬렉션 첫 화면으로 나간다 */
  onLeave: () => void;
}

export function ExportFileProgress({
  exportFile,
  onLeave,
}: ExportFileProgressProps) {
  const { source, file } = exportFile;
  const isShared = file === 'shared';
  const found = useQuery(bulkImportQueries.found(exportFile));
  const links =
    found.data !== undefined && found.data.kind === 'links'
      ? found.data.links
      : [];
  const checks = useQuery(
    bulkImportQueries.linkChecks(
      uniqueByUrl<{ url: string }>(links).map(({ url }) => url),
    ),
  );
  // 화면 입구(`MemberGate`)가 받아 둔 내 정보를 읽기만 한다(C-17 예외)
  const me = useQuery(memberQueries.me());
  const step = toImportStep(
    found.isError ? { kind: 'unreadable' } : found.data,
    checks.data,
  );
  const isPicking = step.kind === 'picking';
  const isGuarded = isPicking || step.kind === 'finding';
  const handleLeave = () => {
    if (isShared) deleteSharedFile();
    onLeave();
  };
  const [isSavingDialogOpen, setIsSavingDialogOpen] = useState(false);
  const exit = useExitGuard(isGuarded, handleLeave, isSavingDialogOpen);

  const router = useRouter();
  const queryClient = useQueryClient();
  const saveLinks = useSaveLinks();
  // 닫히는 동안에도 문구가 남게 창의 열림과 따로 둔다
  const [savingType, setSavingType] = useState<ImportBatch['type']>('LINK');
  const handleSave = (urls: string[]) => {
    // 담는 중 화면으로 넘어가기 전에 또 누른 것이다 — 방금 보낸 담기를 다른 담기로 알리지 않는다
    if (exit.hasLeft()) return;
    // 담는 중인지는 레이아웃의 `ImportBatchWatcher` 가 받아 둔 값을 본다. 받지 못했으면 서버가 막는다
    const saving = savingBatchType(queryClient);
    if (saving !== null) {
      setSavingType(saving);
      setIsSavingDialogOpen(true);
      return;
    }
    // 보낸 뒤의 진행 · 결과는 담는 중 화면이 뮤테이션 캐시에서 읽는다
    saveLinks.mutate({ urls, source });
    if (isShared) deleteSharedFile();
    exit.leaveWith(() => router.replace(ROUTES.collectionSaving));
  };

  // 나가면 Next 가 이 화면을 지우지 않고 숨긴다 — 표시가 남으면 다른 화면에서 창을 닫아도 열려 있는 것으로 세어 뒤로 가기가 헛돈다.
  // 숨길 때 함께 걷히도록 그리지 않고 효과로 단다
  const screenRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = screenRef.current;
    if (!isGuarded || element === null) return;
    element.setAttribute('data-modal-history', '');
    return () => element.removeAttribute('data-modal-history');
  }, [isGuarded]);

  // 기기에 있는 대화 파일을 지우는 일이라 효과로 둔다(C-18) — 읽지 못했거나 모두 담아 둔 파일은 다시 쓰지 않는다
  const isSharedFileDone = isShared && !isGuarded;
  useEffect(() => {
    if (isSharedFileDone) deleteSharedFile();
  }, [isSharedFileDone]);

  return (
    <div ref={screenRef} className="flex flex-1 flex-col">
      <AppBar
        leading={
          <IconButton
            variant="ghost"
            icon={CaretLeftIcon}
            aria-label="뒤로 가기"
            onClick={exit.requestLeave}
          />
        }
      >
        {/* 시안 머리에는 뒤로 가기만 있어 화면 이름은 화면 낭독기에만 준다 */}
        <span className="sr-only">{EXPORT_SOURCE_LABEL[source]}</span>
      </AppBar>
      {step.kind === 'finding' && !checks.isError && (
        <LinkFinding
          source={source}
          foundCount={links.length === 0 ? null : links.length}
        />
      )}
      {step.kind === 'finding' && checks.isError && (
        <LinkCheckError
          error={checks.error}
          onRetry={() => void checks.refetch()}
        />
      )}
      {step.kind === 'failed' && (
        <ImportNotice
          {...exportFailureCopy(step.failure, source)}
          actions={
            <ExportFileButton source={source}>
              다른 파일 고르기
            </ExportFileButton>
          }
        />
      )}
      {step.kind === 'allSaved' && (
        <ImportNotice
          title="새로 담을 링크가 없어요"
          description="모두 이미 담아두었어요."
          actionsVariant="vertical"
          actions={
            <>
              <Button onClick={handleLeave}>컬렉션에서 확인하기</Button>
              <ExportFileButton source={source} variant="text">
                다른 파일 고르기
              </ExportFileButton>
            </>
          }
        />
      )}
      {step.kind === 'picking' && me.data !== undefined && (
        <LinkPicker
          found={step.found}
          checkedUrls={step.checkedUrls}
          myName={me.data.nickname}
          onSave={handleSave}
        />
      )}
      <ExitImportDialog
        open={exit.isConfirmOpen}
        onOpenChange={exit.setIsConfirmOpen}
        isPicking={isPicking}
        onExit={exit.confirmLeave}
      />
      <SavingInProgressDialog
        open={isSavingDialogOpen}
        onOpenChange={setIsSavingDialogOpen}
        type={savingType}
      />
    </div>
  );
}
