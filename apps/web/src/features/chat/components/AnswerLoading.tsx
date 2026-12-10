/**
 * 답변을 만드는 중 — 봇 아이콘 옆에 "모아둔 정보를 살펴보고 있어요." (시안 2798:19766: 가로 사이 8 · `Label 1 Normal/Regular` gray-400)
 * 봇 아이콘은 디자인 파트가 준 `checkout-loading-hop.svg`(1초마다 통통 뛰는 집, 움직임이 그림 안에 있다).
 * ⚠️ 그림 안의 움직임이라 '동작 줄이기' 설정을 따르지 못한다 — 디자인 파트 파일에 정지 그림 지시가 없다.
 * 문구에는 빛이 왼쪽에서 오른쪽으로 지나가는 쉬머(시안 AI Response 인터랙션 3310:33861 — 기본 gray-400 → 빛 gray-800,
 * 1.8초 linear 무한, `background-clip: text` + 그라데이션 위치 애니메이션). 동작 줄이기면 멈춘 gray-400 글자다.
 */
import Image from 'next/image';

import avatarAnswering from '@/features/chat/assets/checkout-loading-hop.svg';
import { CHAT_COPY } from '@/features/chat/chat-copy';

export function AnswerLoading() {
  return (
    <div role="status" className="flex items-center gap-8">
      <Image src={avatarAnswering} alt="" width={24} height={24} unoptimized />
      {/* 가정: 빛의 폭은 시안에 없어 글자 폭 하나(그라데이션 gray-400 → gray-800 → gray-400 을 글자의 2배 폭에) */}
      <p className="animate-chat-shimmer bg-linear-to-r from-gray-400 via-gray-800 to-gray-400 bg-size-[200%_100%] bg-clip-text typo-label-1-normal-regular text-transparent motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-gray-400">
        {CHAT_COPY.answerLoading}
      </p>
    </div>
  );
}
