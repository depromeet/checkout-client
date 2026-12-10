'use client';

/**
 * 탭 밖 화면의 상단 — 공용 `AppBar`(Center · 가운데 제목)의 뒤로 가기를 브라우저 뒤로 가기에 잇는다.
 * 앞 기록이 없으면(주소로 바로 들어옴) `backHref` 로 바꿔 끼운다 — 뒤로만 가면 앱 밖(about:blank)으로 나간다.
 * 저장물 상세 [뒤로 가기](`CollectionItemDetailHeader`)와 같은 방식이다(`goBackOrReplace`).
 */
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { goBackOrReplace } from '@/lib/history';

interface BackPageHeaderProps {
  /** 제목 */
  children: ReactNode;
  /** 앞 기록이 없을 때 갈 곳 — 이 화면으로 들어오는 링크가 있는 화면 */
  backHref: string;
}

export function BackPageHeader({ children, backHref }: BackPageHeaderProps) {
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
          onClick={() => goBackOrReplace(router, backHref)}
        />
      }
    >
      {children}
    </AppBar>
  );
}
