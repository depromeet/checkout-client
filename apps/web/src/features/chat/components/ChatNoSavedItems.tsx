/**
 * 저장물 0개 첫 진입 (CHAT-05, 시안 3012:60229) — 뒤에 `ChatGradientBg`(393×707). 위 72 띠 아래 80 · 좌우 20 · 사이 40 가운데:
 * "꺼내볼 정보가 아직 없네요." / "첫 번째 관심사를 담아볼까요?" `Heading 1/Bold` → 폴더 그림(`EmptyFolder`) · 사이 16 · [정보 담기] Button Medium 검정 · 앞 `Icon/plus` 20.
 * 모션(디자인 파트 checkout-chat-empty-motion): 줄마다 0.1초 · 0.22초에 올라오고, 선반 · 폴더 · 카드는 `EmptyFolder`, 버튼은 1초에 올라온다. 동작 줄이기면 바로 보인다.
 * [정보 담기]를 누르면 컬렉션 탭으로 옮겨 담기 메뉴를 펼친다(`ChatAddItemLink`, PRD CHAT-05).
 */
import { PlusIcon } from '@/components/icons/PlusIcon';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatAddItemLink } from '@/features/chat/components/ChatAddItemLink';
import { ChatGradientBg } from '@/features/chat/components/ChatGradientBg';
import { EmptyFolder } from '@/features/chat/components/EmptyFolder';

const [TITLE_FIRST, TITLE_SECOND] = CHAT_COPY.noSavedItemsTitle;

export function ChatNoSavedItems() {
  return (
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
        <ChatAddItemLink
          size="medium"
          className="animate-chat-rise-fast [animation-delay:1s] motion-reduce:animate-none"
        >
          <PlusIcon className="size-dimension-20" />
          {CHAT_COPY.addItem}
        </ChatAddItemLink>
      </div>
    </div>
  );
}
