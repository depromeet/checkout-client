'use client';

/**
 * 마이페이지 첫 화면 왼쪽 위 뒤로 가기 — 시안 `Icon Button` Outlined · Medium.
 */
import { useRouter } from 'next/navigation';

import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

export function MypageBackButton() {
  const router = useRouter();

  return (
    <IconButton
      variant="outlined"
      size="medium"
      icon={CaretLeftIcon}
      aria-label="뒤로 가기"
      onClick={() => router.back()}
    />
  );
}
