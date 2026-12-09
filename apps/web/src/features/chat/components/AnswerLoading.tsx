/**
 * 답변을 만드는 중 — 봇 아이콘 옆에 "모아둔 정보를 살펴보고 있어요." (시안 2798:19766: 가로 사이 8 · `Label 1 Normal/Regular` gray-400)
 * 봇 아이콘은 디자인 파트가 준 `checkout-loading-hop.svg`(1초마다 통통 뛰는 집, 움직임이 그림 안에 있다).
 * ⚠️ 그림 안의 움직임이라 '동작 줄이기' 설정을 따르지 못한다 — 디자인 파트 파일에 정지 그림 지시가 없다.
 */
import Image from 'next/image';

import avatarAnswering from '@/features/chat/assets/checkout-loading-hop.svg';
import { CHAT_COPY } from '@/features/chat/chat-copy';

export function AnswerLoading() {
  return (
    <div role="status" className="flex items-center gap-8">
      <Image src={avatarAnswering} alt="" width={24} height={24} unoptimized />
      <p className="typo-label-1-normal-regular text-gray-400">
        {CHAT_COPY.answerLoading}
      </p>
    </div>
  );
}
