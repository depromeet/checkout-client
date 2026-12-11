'use client';

/**
 * 오른쪽 위 ⋯ 메뉴 — 하루 질문 한도와 [새 대화 시작하기] (CHAT-07, 시안 2798:19889 · 2798:19928 · 2798:19966).
 * - ⋯ 버튼은 공용 `ChatFab`(48 원형 유리) + `dots-three` — 12/8 20:49 시안에서 모든 채팅 화면이 이것으로 통일됐다
 * - 한도는 DailyLimitMeter
 * - 답변을 만드는 동안 [새 대화 시작하기]는 꺼진다 (CHAT-07)
 * - 메뉴도 창처럼 휴대폰 뒤로 가기로 메뉴만 닫힌다(`useModalHistory`) — 확인 창을 열면 메뉴의 기록 칸을 창이 넘겨받는다
 * - 누르면 확인 창을 띄운다 — 문구 · 버튼은 PRD CHAT-07(12/3 확정) · 시안 2798:19978 [취소] / [새 대화 시작하기]
 * - 확인 창은 Dialog Double · Center, [취소] Secondary · [새 대화 시작하기] Primary 를 한 줄에 같은 폭으로 (시안 2798:19966)
 * ⚠️ 판 · 칸 · 창의 반경 · 그림자 · 딤 · 칸 글자는 공용 `Menu` · `MenuItem` · `Dialog` 그대로 — 시안(판 반경 16 · 그림자 Large · 칸 Medium 글자 · 딤 검정 20%)과 다른 값은 디자이너에게 넘긴다(12/8 사용자 결정)
 * ⚠️ C-56 예외: 메뉴 폭 260 은 토큰에 없어 시안 값 그대로 쓴다.
 */
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import { ChatFab } from '@/components/chat-fab/ChatFab';
import { Dialog } from '@/components/dialog/Dialog';
import { useModalHistory } from '@/components/dialog/useModalHistory';
import { Divider } from '@/components/divider/Divider';
import { DotsThreeIcon } from '@/components/icons/DotsThreeIcon';
import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { DailyLimitMeter } from '@/features/chat/components/DailyLimitMeter';
import type { DailyLimit } from '@/lib/api/chat-message.schema';

interface ChatMenuProps {
  dailyLimit: DailyLimit;
  canStartNewChat: boolean;
  onStartNewChat: () => void;
  /** 밖에서 자리를 잡을 때만 (C-60) */
  className?: string;
}

export function ChatMenu({
  dailyLimit,
  canStartNewChat,
  onStartNewChat,
  className,
}: ChatMenuProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useModalHistory(isMenuOpen, () => setIsMenuOpen(false));

  // 메뉴 밖을 누르거나 Esc 를 누르면 닫는다 — 문서 전체 이벤트라 효과에서 한다 (C-18)
  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        (containerRef.current === null ||
          !containerRef.current.contains(event.target))
      )
        setIsMenuOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const handleOpenConfirm = () => {
    setIsMenuOpen(false);
    setIsConfirmOpen(true);
  };

  const handleConfirm = () => {
    setIsConfirmOpen(false);
    onStartNewChat();
  };

  return (
    <div ref={containerRef} className={className}>
      <ChatFab
        icon={DotsThreeIcon}
        aria-label={CHAT_COPY.moreLabel}
        aria-expanded={isMenuOpen}
        onClick={() => setIsMenuOpen((open) => !open)}
      />
      {isMenuOpen && (
        <Menu
          aria-label={CHAT_COPY.moreLabel}
          className="absolute top-full right-0 mt-8 w-[260px]"
        >
          <DailyLimitMeter {...dailyLimit} />
          {/* 시안 3015:28891 — 구분선은 판 안쪽 칸(좌우 20)의 폭이라 끝까지 닿지 않는다 */}
          <Divider className="mx-20" />
          <MenuItem disabled={!canStartNewChat} onClick={handleOpenConfirm}>
            {CHAT_COPY.startNewChat}
          </MenuItem>
        </Menu>
      )}
      <Dialog
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        variant="double"
        align="center"
        title={CHAT_COPY.newChatConfirmTitle}
        actions={
          <>
            <Button
              variant="secondary"
              size="medium"
              onClick={() => setIsConfirmOpen(false)}
            >
              {CHAT_COPY.cancel}
            </Button>
            <Button size="medium" onClick={handleConfirm}>
              {CHAT_COPY.startNewChat}
            </Button>
          </>
        }
      >
        {CHAT_COPY.newChatConfirmDescription}
      </Dialog>
    </div>
  );
}
