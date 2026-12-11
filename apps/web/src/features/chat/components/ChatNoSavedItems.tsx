/**
 * 저장물 0개 첫 진입 (CHAT-05, 시안 3012:60229) — 뒤에 `ChatGradientBg`(393×707). 위 72 띠 아래 80 · 좌우 20 · 사이 40 가운데:
 * "꺼내볼 정보가 아직 없네요." / "첫 번째 관심사를 담아볼까요?" `Heading 1/Bold` → 폴더 그림(`EmptyFolder`) · 사이 16 · [첫 링크 담기] Button Medium 검정 · 앞 `Icon/plus` 20.
 * 모션(디자인 파트 checkout-chat-empty-motion): 줄마다 0.1초 · 0.22초에 올라오고, 선반 · 폴더 · 카드는 `EmptyFolder`, 버튼은 1초에 올라온다. 동작 줄이기면 바로 보인다.
 * [첫 링크 담기]를 누르면 탭을 옮기지 않고 담기 시트(`ChatFirstLinkSheet`)를 띄운다(PRD CHAT-05). 시트는 이 화면이 연다(C-22).
 * 아이콘은 공용 `Button` 에 아이콘 자리가 없어 글자와 함께 children 으로 넣는다 — 버튼의 사이 4(`spacing/4`)가 시안과 같다.
 */
import { useState } from 'react';

import { Button } from '@/components/button/Button';
import { PlusIcon } from '@/components/icons/PlusIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatFirstLinkSheet } from '@/features/chat/components/ChatFirstLinkSheet';
import { ChatGradientBg } from '@/features/chat/components/ChatGradientBg';
import { EmptyFolder } from '@/features/chat/components/EmptyFolder';

const [TITLE_FIRST, TITLE_SECOND] = CHAT_COPY.noSavedItemsTitle;

interface ChatNoSavedItemsProps {
  /** 시트에서 새로 담았을 때 — 화면이 토스트로 알린다 */
  onFirstLinkSaved: () => void;
  /** 동의를 철회한 동안 시트의 [링크 담기]를 눌렀을 때 — 화면이 안내 창을 띄운다 (COMMON-03) */
  onConsentRequired: () => void;
}

export function ChatNoSavedItems({
  onFirstLinkSaved,
  onConsentRequired,
}: ChatNoSavedItemsProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  return (
    <>
      <div className="flex flex-col items-center gap-40 px-20 pt-[152px] text-center in-data-keyboard-open:pt-72">
        {/* 바탕은 화면에 고정해 스크롤 칸 높이에 들지 않는다(ChatGreeting 과 같음) */}
        <ChatGradientBg variant="noSavedItems" />
        <p className="relative typo-heading-1-bold text-gray-900">
          <span className="block animate-chat-rise [animation-delay:0.1s] motion-reduce:animate-none">
            {TITLE_FIRST}
          </span>
          <span className="block animate-chat-rise [animation-delay:0.22s] motion-reduce:animate-none">
            {TITLE_SECOND}
          </span>
        </p>
        <div className="relative flex flex-col items-center gap-16">
          <EmptyFolder />
          <Button
            variant="action"
            size="medium"
            onClick={() => setIsSheetOpen(true)}
            className="animate-chat-rise-fast [animation-delay:1s] motion-reduce:animate-none"
          >
            <PlusIcon className="size-dimension-20" />
            {CHAT_COPY.addFirstLink}
          </Button>
        </div>
      </div>
      {/* 시트는 가운데 정렬 칸 밖에 둔다 — 안에 두면 text-center 를 물려받아 입력칸 오류 문구가 가운데로 간다(시안은 왼쪽, #228) */}
      <ChatFirstLinkSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        onSaved={onFirstLinkSaved}
        onConsentRequired={onConsentRequired}
      />
    </>
  );
}
