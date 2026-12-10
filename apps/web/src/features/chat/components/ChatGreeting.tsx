/**
 * 첫 진입 인사 (CHAT-05, 시안 3015:29592) — 위 72 띠 아래 80 · 좌우 20 · 사이 20 가운데: 집 아이콘 28 → "<닉네임>님 어서 오세요." / "어떤 정보를 꺼내드릴까요?" `Heading 1/Bold` gray-900.
 * 뒤에 `ChatGradientBg`. 닉네임은 내 정보(A-5), 이미 받아 둔 값이면 기다리지 않는다.
 * 모션(디자인 파트 checkout-chat-intro-motion): 집 아이콘은 그림 안에 1.3초 한 번 도는 움직임이 있고, 줄마다 0.4초 · 0.52초에 10px 올라오며 나타난다.
 * 동작 줄이기면 집은 멈춘 아이콘(checkout-loading-idle.svg)으로, 글은 바로 보인다(파일 지시대로).
 */
import Image from 'next/image';

import { useSuspenseQuery } from '@tanstack/react-query';

import introHouse from '@/features/chat/assets/checkout-intro-house.svg';
import avatarIdle from '@/features/chat/assets/checkout-loading-idle.svg';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatGradientBg } from '@/features/chat/components/ChatGradientBg';
import { memberQueries } from '@/features/member/member-queries';

export function ChatGreeting() {
  const { data: me } = useSuspenseQuery(memberQueries.me());

  return (
    // 바탕(606)은 화면에 고정해 스크롤 칸 높이에 들지 않는다 — 칸에 두면 스크롤이 생기고, 칸에서 자르면 입력창이 커질 때 잘린 줄이 보인다
    <div className="relative pt-72">
      <ChatGradientBg variant="greeting" />
      <div className="relative flex flex-col items-center gap-20 px-20 pt-80 text-center">
        <picture>
          <source
            media="(prefers-reduced-motion: reduce)"
            srcSet={avatarIdle.src}
          />
          <Image src={introHouse} alt="" width={28} height={28} unoptimized />
        </picture>
        <p className="typo-heading-1-bold text-gray-900">
          <span className="block animate-chat-rise [animation-delay:0.4s] motion-reduce:animate-none">
            {`${me.nickname}님 ${CHAT_COPY.greetingWelcome}`}
          </span>
          <span className="block animate-chat-rise [animation-delay:0.52s] motion-reduce:animate-none">
            {CHAT_COPY.greetingAsk}
          </span>
        </p>
      </div>
    </div>
  );
}
