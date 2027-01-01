'use client';

/**
 * 고른 내보내기 파일 — 가이드에서 고르고 링크 찾기 화면(`/bulk-import`)이 읽는다.
 * 파일은 주소에 실을 수 없고 기기 밖으로 내보내지 않아 메모리에만 둔다. 새로고침하면 사라진다.
 * 앱이 공유받은 파일도 `File` 과 가져온 곳을 `setFile` 로 넘기면 같은 화면으로 이어진다.
 */
import { createContext, type ReactNode, use, useState } from 'react';

import type {
  ExportFile,
  ExportSource,
} from '@/features/bulk-import/export-file';

interface ExportFileControl {
  /** 아직 고르지 않았으면 null */
  exportFile: ExportFile | null;
  setFile: (file: File, source: ExportSource) => void;
}

const ExportFileContext = createContext<ExportFileControl | null>(null);

/** `ExportFileProvider` 밖에서 부르면 파일을 넘길 곳이 없어 던진다 */
export function useExportFile() {
  const control = use(ExportFileContext);
  if (control === null)
    throw new Error('useExportFile 은 ExportFileProvider 안에서만 쓴다');
  return control;
}

interface ExportFileProviderProps {
  children: ReactNode;
}

export function ExportFileProvider({ children }: ExportFileProviderProps) {
  const [exportFile, setExportFile] = useState<ExportFile | null>(null);

  return (
    <ExportFileContext
      value={{
        exportFile,
        setFile: (file, source) =>
          setExportFile((previous) => ({
            id: previous === null ? 1 : previous.id + 1,
            file,
            source,
          })),
      }}
    >
      {children}
    </ExportFileContext>
  );
}
