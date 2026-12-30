/**
 * [정보 담기] — 저장물이 0개일 때 컬렉션 탭으로 옮겨 담기 메뉴를 펼친다 (PRD CHAT-05, #457).
 * 첫 진입 화면(`ChatNoSavedItems`, Medium)과 입력창 위 안내(`ChatNoSavedItemsNotice`, Small)가 같이 쓴다.
 * 이동이라 `Button` 대신 링크로 그린다(C-42) — 모양은 `Button` Action 과 같다.
 * 앱에서는 하단 탭으로 옮길 때처럼 방문 기록을 다룬다(`useAppTabNavigation`).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';

import { useCollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { useAppTabNavigation } from '@/features/navigation/useAppTabNavigation';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

const SIZE_CLASS = {
  medium: 'h-dimension-48 rounded-12 px-16 typo-body-2-normal-bold',
  small: 'h-dimension-32 rounded-8 px-12 typo-label-1-normal-bold',
} as const;

interface ChatAddItemLinkProps {
  /** `Button` 의 같은 이름 크기 */
  size: keyof typeof SIZE_CLASS;
  /** 자리 잡기 · 모션만 */
  className?: string;
  children: ReactNode;
}

export function ChatAddItemLink({
  size,
  className,
  children,
}: ChatAddItemLinkProps) {
  const addMenuRequest = useCollectionAddMenuRequest();
  const navigateTab = useAppTabNavigation();

  // 새 탭으로 열 때는 불리지 않는다 — 이 화면에 요청이 남지 않는다
  const handleNavigate = (event: { preventDefault: () => void }) => {
    addMenuRequest.request();
    navigateTab(ROUTES.collection, event);
  };

  return (
    <Link
      href={ROUTES.collection}
      onNavigate={handleNavigate}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-4 bg-gray-900 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-gray-800',
        SIZE_CLASS[size],
        className,
      )}
    >
      {children}
    </Link>
  );
}
