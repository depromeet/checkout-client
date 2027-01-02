'use client';

/**
 * 외부 AI 전송 동의를 철회한 채 카카오톡 파일을 공유했을 때 — 파일을 읽기 전에 동의 창을 띄운다(PRD 4절 예외 · COMMON-03).
 * 동의하면 내 정보가 바뀌어 부르는 쪽(`SharedKakaoScreen`)이 이 화면 대신 링크 찾기를 그린다. 취소하면 나간다.
 * 창이 쥔 방문 기록 칸을 걷은 뒤에 나간다 — 걷히는 뒤로 가기가 창 닫기로 다시 와서, 나가기는 한 번만 한다.
 */
import { useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface SharedFileConsentProps {
  /** 동의하지 않고 닫았다 */
  onDecline: () => void;
}

export function SharedFileConsent({ onDecline }: SharedFileConsentProps) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(true);
  const isLeavingRef = useRef(false);
  // 나간 뒤 앞으로 가기로 돌아오면 상태가 남아 있어, 숨길 때 되돌려 다시 묻는다
  useCloseOnHide(() => {
    isLeavingRef.current = false;
    setIsOpen(true);
  });

  const handleOpenChange = (open: boolean) => {
    if (open) return;
    // 동의를 저장한 뒤에도 창 닫기가 온다 — 그때는 나가지 않는다
    const me = queryClient.getQueryData(memberQueries.me().queryKey);
    if (me !== undefined && !isAiConsentWithdrawn(me)) return;
    leaveModalHistory(() => {
      if (isLeavingRef.current) return;
      isLeavingRef.current = true;
      setIsOpen(false);
      onDecline();
    });
  };

  return (
    <ConsentRequiredDialog open={isOpen} onOpenChange={handleOpenChange} />
  );
}
