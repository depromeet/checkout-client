/**
 * 챗봇 말 한 덩이 — 시안 `AI Response`(3015:27580): 위에 봇 아이콘 24(`AI Avatar / 답변완료`), 사이 10, 아래 내용(사이 14).
 * 봇 아이콘은 디자인 파트가 준 `checkout-loading-idle.svg` 그대로.
 */
import Image from 'next/image';
import type { ReactNode } from 'react';

import avatarIdle from '@/features/chat/assets/checkout-loading-idle.svg';

interface BotBubbleProps {
  children: ReactNode;
}

export function BotBubble({ children }: BotBubbleProps) {
  return (
    <div className="flex flex-col items-start gap-10">
      <Image src={avatarIdle} alt="" width={24} height={24} unoptimized />
      <div className="flex w-full flex-col items-start gap-14">{children}</div>
    </div>
  );
}
