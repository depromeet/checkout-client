'use client';

/**
 * 저장물 목록(전체 · 미확인 · 북마크)의 상단. 뒤로 가기는 저장물 상세(`CollectionItemDetailHeader`)처럼 브라우저 뒤로 가기다 —
 * 컬렉션을 새로 열면 거기서 뒤로 갔을 때 방금 나온 목록으로 다시 들어간다. 앞 기록이 없으면(주소로 바로 들어옴) 컬렉션으로 바꿔 끼운다.
 */
import { useRouter } from 'next/navigation';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { ItemFilter } from '@/lib/api/get-items.schema';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

export const COLLECTION_LIST_COPY = {
  ALL: {
    title: '전체',
    description: '지금까지 담아둔 모든 정보예요.',
    summary: '모아둔 정보',
  },
  UNCONFIRMED: {
    title: '미확인',
    description: '담아두었던 정보를 하나씩 꺼내보세요.',
    summary: '아직 열어보지 않은 정보',
  },
  BOOKMARKED: {
    title: '북마크',
    description: '다시 보고 싶은 정보만 모았어요.',
    summary: '북마크한 정보',
  },
} satisfies Record<
  ItemFilter,
  { title: string; description: string; summary: string }
>;

interface CollectionListHeaderProps {
  filter: ItemFilter;
}

export function CollectionListHeader({ filter }: CollectionListHeaderProps) {
  const router = useRouter();
  const { title, description } = COLLECTION_LIST_COPY[filter];

  return (
    <>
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
        {title}
      </AppBar>
      <p className="px-20 typo-label-1-normal-regular text-gray-500">
        {description}
      </p>
    </>
  );
}
