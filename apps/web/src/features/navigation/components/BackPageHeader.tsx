'use client';

/**
 * 탭 밖 화면의 상단 — 공용 `AppBar`(Center · 가운데 제목)의 뒤로 가기를 브라우저 뒤로 가기에 잇는다.
 */
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

interface BackPageHeaderProps {
  /** 제목 */
  children: ReactNode;
}

export function BackPageHeader({ children }: BackPageHeaderProps) {
  const router = useRouter();

  return (
    <AppBar
      variant="center"
      leading={
        <IconButton
          variant="ghost"
          size="medium"
          icon={CaretLeftIcon}
          aria-label="뒤로 가기"
          onClick={() => router.back()}
        />
      }
    >
      {children}
    </AppBar>
  );
}
