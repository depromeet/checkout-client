'use client';

/**
 * 저장물 상세의 상단 — 시안 "콘텐츠 상세"는 제목 없이 뒤로 가기만 있다.
 * 공용 `AppBar` 는 제목 칸(`<h1>`)을 늘 그려, 제목이 본문에 있는 상세에서는 빈 제목이 하나 더 생겨 쓰지 않는다.
 * 뒤로 가기는 `BackPageHeader` 처럼 브라우저 뒤로 가기라 목록의 스크롤 자리가 남는다.
 * 앞 기록이 없으면(주소로 바로 들어옴) 진입 화면(`backHref`)으로 간다.
 */
import { useRouter } from 'next/navigation';

import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { IconProps } from '@/components/icons/SvgIcon';
import { cn } from '@/lib/cn';
import { goBackOrReplace } from '@/lib/history';

interface CollectionItemDetailHeaderProps {
  backHref: string;
}

// 위 막대의 아이콘은 시안대로 진하다 (시안 App Bar 5804:27612) — 북마크 · 더보기와 같다
const backIcon = (props: IconProps) => (
  <CaretLeftIcon {...props} className={cn(props.className, 'text-gray-900')} />
);

export function CollectionItemDetailHeader({
  backHref,
}: CollectionItemDetailHeaderProps) {
  const router = useRouter();

  return (
    <header className="flex h-dimension-56 items-center px-8">
      <IconButton
        variant="ghost"
        size="large"
        icon={backIcon}
        aria-label="뒤로 가기"
        onClick={() => goBackOrReplace(router, backHref)}
      />
    </header>
  );
}
