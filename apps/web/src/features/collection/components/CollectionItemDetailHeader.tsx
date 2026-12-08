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

interface CollectionItemDetailHeaderProps {
  backHref: string;
}

export function CollectionItemDetailHeader({
  backHref,
}: CollectionItemDetailHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (window.history.length > 1) router.back();
    else router.replace(backHref);
  };

  return (
    <header className="flex h-dimension-app-bar-height items-center px-8">
      <IconButton
        variant="ghost"
        size="medium"
        icon={CaretLeftIcon}
        aria-label="뒤로 가기"
        onClick={handleBack}
      />
    </header>
  );
}
