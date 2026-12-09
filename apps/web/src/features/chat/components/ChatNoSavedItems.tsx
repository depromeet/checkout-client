/**
 * 저장물 0개 첫 진입 (CHAT-05, 시안 3012:60229) — 위 72 띠 아래 80 · 좌우 20 · 사이 40 가운데:
 * "꺼내볼 정보가 아직 없네요." / "첫 번째 관심사를 담아볼까요?" `Heading 1/Bold` → 폴더 그림(`EmptyFolder`) · 사이 16 · [첫 링크 담기] Button Medium 검정.
 * 모션(디자인 파트 checkout-chat-empty-motion): 줄마다 0.1초 · 0.22초에 올라오고, 선반 · 폴더 · 카드는 `EmptyFolder`, 버튼은 1초에 올라온다. 동작 줄이기면 바로 보인다.
 * ⚠️ [첫 링크 담기]는 채팅 안 링크 입력창(PRD CHAT-05)을 붙이기 전까지 꺼 둔다 — 가져오기 PR(#49 · #77) 병합 뒤 이 PR 에서 잇는다.
 * ⚠️ 시안 버튼 앞 `plus` 20 은 공용 `Button` 에 아이콘 자리가 없어 아직 뺀다.
 */
import { Button } from '@/components/button/Button';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { EmptyFolder } from '@/features/chat/components/EmptyFolder';

const [TITLE_FIRST, TITLE_SECOND] = CHAT_COPY.noSavedItemsTitle;

export function ChatNoSavedItems() {
  return (
    <div className="flex flex-col items-center gap-40 px-20 pt-[152px] text-center">
      <p className="typo-heading-1-bold text-gray-900">
        <span className="block animate-chat-rise [animation-delay:0.1s] motion-reduce:animate-none">
          {TITLE_FIRST}
        </span>
        <span className="block animate-chat-rise [animation-delay:0.22s] motion-reduce:animate-none">
          {TITLE_SECOND}
        </span>
      </p>
      <div className="flex flex-col items-center gap-16">
        <EmptyFolder />
        <Button
          variant="action"
          size="medium"
          disabled
          className="animate-chat-rise-fast [animation-delay:1s] motion-reduce:animate-none"
        >
          {CHAT_COPY.addFirstLink}
        </Button>
      </div>
    </div>
  );
}
