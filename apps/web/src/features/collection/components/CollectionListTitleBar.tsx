'use client';

/**
 * 새 목록의 제목 줄 (INSIGHT-04, 시안 5804:27939 · 5804:28019). 전체 · 카테고리 목록은 제목을 눌러 카테고리를 고른다.
 * 뒤로 가기는 브라우저 뒤로 가기다(C-67). 앞 기록이 없으면(주소로 바로 들어옴) 컬렉션으로 바꿔 끼운다.
 */
import { useRouter } from 'next/navigation';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretDownIcon } from '@/components/icons/CaretDownIcon';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

interface CollectionListTitleBarProps {
  title: string;
  /** 카테고리 선택 시트를 연다. 고를 수 없으면(북마크 목록 · 담은 저장물이 하나도 없음) null — 화살표를 숨긴다 */
  onPickCategory: (() => void) | null;
}

export function CollectionListTitleBar({
  title,
  onPickCategory,
}: CollectionListTitleBarProps) {
  const router = useRouter();

  return (
    <AppBar
      leading={
        <IconButton
          variant="ghost"
          size="medium"
          icon={CaretLeftIcon}
          aria-label="컬렉션으로 돌아가기"
          onClick={() => goBackOrReplace(router, ROUTES.collection)}
        />
      }
    >
      {onPickCategory === null ? (
        title
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label={`${title}, 카테고리 선택`}
          onClick={onPickCategory}
          className="flex h-dimension-40 max-w-full items-center gap-8 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900"
        >
          <span className="truncate">{title}</span>
          <span className="flex size-dimension-24 shrink-0 items-center justify-center rounded-8 border border-gray-100">
            <CaretDownIcon className="size-dimension-16" />
          </span>
        </button>
      )}
    </AppBar>
  );
}
