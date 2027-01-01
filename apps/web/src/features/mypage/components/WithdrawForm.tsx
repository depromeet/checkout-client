'use client';

/**
 * 회원 탈퇴 사유 → 확인 → 완료 · 실패. 확인 창의 [탈퇴하기]는 탈퇴(A-8)를 요청하고, 결과로 완료 · 실패 화면을 가른다.
 * 실패 [다시 시도하기]는 같은 사유로 바로 다시 요청하고, [취소]와 왼쪽 위 뒤로 가기는 마이페이지로 간다(PRD COMMON-04, `useGoToTab`).
 * 다시 동의 화면에서 들어왔으면 마이페이지 대신 그 화면으로 돌아간다(PRD COMMON-03).
 * 단계는 요청 상태와 확인 창으로 정한다(`toWithdrawStep`). 보내는 동안은 창을 닫지 않는다 — 버튼과 같이 Esc 도 막는다.
 * 사유 · 확인 창은 `WithdrawReasonForm`, 완료는 `WithdrawDone`(뒤로가기 없는 머리까지), 실패는 `WithdrawResult` 가 그린다.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { WithdrawalReason } from '@/features/member/api/withdraw-member.schema';
import { useWithdrawMember } from '@/features/member/member-queries';
import { WithdrawDone } from '@/features/mypage/components/WithdrawDone';
import { WithdrawReasonForm } from '@/features/mypage/components/WithdrawReasonForm';
import { WithdrawResult } from '@/features/mypage/components/WithdrawResult';
import { toWithdrawStep } from '@/features/mypage/utils';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { useGoToTab } from '@/features/navigation/useGoToTab';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

interface WithdrawFormProps {
  /** 들어온 화면 — 탈퇴를 그만두면 그리로 돌아간다 */
  from: 'mypage' | 'reagree';
}

export function WithdrawForm({ from }: WithdrawFormProps) {
  const router = useRouter();
  const goToTab = useGoToTab();
  const withdraw = useWithdrawMember();
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const step = toWithdrawStep(withdraw.status, isConfirmOpen);

  const handleConfirmOpenChange = (open: boolean) => {
    if (!open && withdraw.isPending) return;
    setIsConfirmOpen(open);
  };

  const handleWithdraw = (reasons: readonly WithdrawalReason[]) => {
    const closeConfirm = () => setIsConfirmOpen(false);
    withdraw.mutate(reasons, {
      onSuccess: closeConfirm,
      // 실패하면 창이 화면째 바뀌어 창이 쌓은 기록 칸이 남는다 — 남기면 실패 화면에서 기기 뒤로 가기를 두 번 눌러야 한다
      onError: () => leaveModalHistory(closeConfirm),
    });
  };

  const handleCancel = () => {
    if (from === 'mypage') goToTab(ROUTES.mypage);
    else goBackOrReplace(router, ROUTES.signupConsent);
  };

  // 실패 화면은 요청을 한 번 보낸 뒤에만 보이므로 지난 사유가 있다
  const handleRetry = () => {
    if (withdraw.variables !== undefined) handleWithdraw(withdraw.variables);
  };

  if (step === 'done') return <WithdrawDone />;

  return step === 'failed' ? (
    <>
      {/* 왼쪽 위 뒤로 가기는 [취소]와 같다 (PRD COMMON-04) */}
      <AppBar
        variant="center"
        leading={
          <IconButton
            variant="ghost"
            size="medium"
            icon={CaretLeftIcon}
            aria-label="뒤로 가기"
            onClick={handleCancel}
          />
        }
      >
        회원탈퇴
      </AppBar>
      <WithdrawResult
        variant="failed"
        isRetrying={withdraw.isPending}
        onCancel={handleCancel}
        onRetry={handleRetry}
      />
    </>
  ) : (
    <>
      {/* 앞 기록이 없으면 들어오는 링크가 있는 화면으로 — 마이페이지 메뉴(`MypageMenu`) · 다시 동의(`ReagreeForm`) */}
      <BackPageHeader
        backHref={from === 'mypage' ? ROUTES.mypage : ROUTES.signupConsent}
      >
        회원탈퇴
      </BackPageHeader>
      <WithdrawReasonForm
        isConfirmOpen={isConfirmOpen}
        onConfirmOpenChange={handleConfirmOpenChange}
        isWithdrawing={withdraw.isPending}
        onWithdraw={handleWithdraw}
      />
    </>
  );
}
