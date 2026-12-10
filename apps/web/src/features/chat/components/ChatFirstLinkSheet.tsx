'use client';

/**
 * 챗봇 [첫 링크 담기] 시트 (PRD CHAT-05) — 탭을 옮기지 않고 채팅 위에 가져오기와 같은 담기 시트를 띄운다(시안 `Bottom Sheet` 3015:25091, 12/10 팀 결정).
 * 손잡이 · 제목 "새로운 링크 담기" 와 '남은 횟수' · 입력 묶음 · [링크 담기]. 입력 · 저장 흐름은 가져오기 담기 영역과 같은 `SaveLinkForm`.
 * 시안대로 닫기 버튼 없이 제목 줄 오른쪽에 '남은 횟수'를 둔다. 닫기는 시트 바깥(딤) 누르기 · Esc (12/10 팀 결정).
 * 제목 줄은 공용 시트 헤더(제목 + 닫기)가 아니라 시안 헤더 자리(높이 56 · 좌우 20)에 직접 그린다.
 * 동의를 철회한 동안 [링크 담기]를 누르면 저장하지 않고 채팅 화면의 안내 창을 시트 위에 띄운다 — 다른 막은 버튼과 같다 (PRD COMMON-03).
 * 새로 담으면 시트를 닫고 쓰는 쪽에 알린다(인사 화면 위 토스트 — 시안 3425:8963). 담기 실패는 시트가 모달이라 시트 안 위에 토스트로 알린다.
 */
import { useEffect, useState } from 'react';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Toast } from '@/components/toast/Toast';
import { CHAT_COPY } from '@/features/chat/chat-copy';
import { SaveLimitLabel } from '@/features/import/components/SaveLimitLabel';
import { SaveLinkForm } from '@/features/import/components/SaveLinkForm';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

/** 담기 실패 토스트가 떠 있는 시간 — 가져오기 탭 담기 실패와 같다 */
const SAVE_FAILED_TOAST_MS = 3_000;

interface ChatFirstLinkSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 새로 담았을 때 — 시트는 이 컴포넌트가 닫는다 */
  onSaved: () => void;
  /** 동의를 철회한 동안 [링크 담기]를 눌렀을 때 — 안내 창은 채팅 화면이 시트 위에 띄운다 (COMMON-03) */
  onConsentRequired: () => void;
}

export function ChatFirstLinkSheet({
  open,
  onOpenChange,
  onSaved,
  onConsentRequired,
}: ChatFirstLinkSheetProps) {
  const [saveFailed, setSaveFailed] = useState(false);
  // 다른 탭에 갔다 돌아오면 떠 있던 담기 실패 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setSaveFailed(false));

  // 토스트 내리기 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    if (!saveFailed) return;
    const id = setTimeout(() => setSaveFailed(false), SAVE_FAILED_TOAST_MS);
    return () => clearTimeout(id);
  }, [saveFailed]);

  const handleSaved = () => {
    setSaveFailed(false);
    onOpenChange(false);
    onSaved();
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={onOpenChange}
      handle
      aria-label={CHAT_COPY.firstLinkSheetTitle}
      closeOnBackdropClick
    >
      {/* 공용 시트 콘텐츠 자리(위아래 8)의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
      <div className="-mt-8 flex h-56 items-center justify-between gap-8">
        <h2 className="typo-heading-2-bold text-gray-900">
          {CHAT_COPY.firstLinkSheetTitle}
        </h2>
        <SaveLimitLabel />
      </div>
      <div className="flex flex-col gap-8 pt-8 pb-4">
        {saveFailed && (
          <Toast status="negative">{CHAT_COPY.firstLinkSaveFailed}</Toast>
        )}
        <SaveLinkForm
          onSaved={handleSaved}
          onSaveFailed={() => setSaveFailed(true)}
          onConsentRequired={onConsentRequired}
          // 가져오기 탭 밖이라 컬렉션에 없는 저장물의 [보러가기]는 가져오기 탭으로 옮긴다
          onViewImportList={null}
        />
      </div>
    </BottomSheet>
  );
}
