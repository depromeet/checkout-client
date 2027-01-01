'use client';

/**
 * 내보낸 파일을 고르는 버튼 — 가이드의 [파일 올리기]와 오류 화면의 [다른 파일 고르기].
 * PC 는 고를 수 있는 형식을 막지 않는다. 휴대폰은 사진 · 카메라가 나오지 않게 정한다(`toExportFileAccept`). 다른 파일이면 읽은 뒤 알린다.
 */
import { type ChangeEvent, useRef } from 'react';

import { Button, type ButtonProps } from '@/components/button/Button';
import { useExportFile } from '@/features/bulk-import/components/ExportFileProvider';
import type { ExportSource } from '@/features/bulk-import/export-file';
import { toExportFileAccept } from '@/features/bulk-import/utils';

interface ExportFileButtonProps extends Omit<ButtonProps, 'onClick'> {
  source: ExportSource;
  /** 파일을 넘긴 뒤 할 일 — 다른 화면이면 링크 찾기로 옮긴다 */
  onPicked?: () => void;
}

export function ExportFileButton({
  source,
  onPicked = () => {},
  ...props
}: ExportFileButtonProps) {
  const { setFile } = useExportFile();
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    const input = inputRef.current;
    if (input === null) return;
    // 기기는 누를 때 읽는다 — 그리는 중에는 읽지 않는다(C-18)
    input.accept = toExportFileAccept(window.navigator.userAgent);
    input.click();
  };
  const handleChange = ({ currentTarget }: ChangeEvent<HTMLInputElement>) => {
    const file =
      currentTarget.files === null ? null : currentTarget.files.item(0);
    // 같은 파일을 다시 골라도 바뀐 것으로 알게 비운다
    currentTarget.value = '';
    if (file === null) return;
    setFile(file, source);
    onPicked();
  };

  return (
    <>
      <Button {...props} onClick={handleClick} />
      <input
        ref={inputRef}
        type="file"
        aria-label="가져올 파일"
        hidden
        onChange={handleChange}
      />
    </>
  );
}
