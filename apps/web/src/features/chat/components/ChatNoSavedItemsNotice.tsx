/**
 * 대화가 있는데 저장물이 0개일 때 입력창 위 안내 — 동의 철회 안내와 같은 상자(`Alert`, 시안 3009:21700)에 문구와 [첫 링크 담기] (디자인 답변 12/10).
 * PRD CHAT-05 는 대화가 비었을 때의 저장물 0개 화면만 정해, 대화가 있으면 안내 없이 전송만 꺼져 있었다.
 * [첫 링크 담기]는 대화가 빈 0개 화면(`ChatNoSavedItems`)과 같은 담기 시트를 띄운다. 시트는 이 안내가 연다(C-22).
 */
import { useState } from 'react';

import { Alert } from '@/components/alert/Alert';
import { Button } from '@/components/button/Button';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatFirstLinkSheet } from '@/features/chat/components/ChatFirstLinkSheet';

interface ChatNoSavedItemsNoticeProps {
  /** 시트에서 새로 담았을 때 — 화면이 토스트로 알린다 */
  onFirstLinkSaved: () => void;
  /** 동의를 철회한 동안 시트의 [링크 담기]를 눌렀을 때 — 화면이 안내 창을 띄운다 (COMMON-03) */
  onConsentRequired: () => void;
}

export function ChatNoSavedItemsNotice({
  onFirstLinkSaved,
  onConsentRequired,
}: ChatNoSavedItemsNoticeProps) {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  return (
    <>
      <Alert
        action={
          <Button
            type="button"
            variant="action"
            size="small"
            onClick={() => setIsSheetOpen(true)}
          >
            {CHAT_COPY.addFirstLink}
          </Button>
        }
      >
        {CHAT_COPY.noSavedItemsNotice}
      </Alert>
      <ChatFirstLinkSheet
        open={isSheetOpen}
        onOpenChange={setIsSheetOpen}
        onSaved={onFirstLinkSaved}
        onConsentRequired={onConsentRequired}
      />
    </>
  );
}
