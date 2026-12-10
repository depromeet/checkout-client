'use client';

/**
 * 회원 탈퇴 사유 → 확인 → 완료 · 실패. 확인 창의 [탈퇴하기]는 탈퇴(A-8)를 요청하고, 결과로 완료 · 실패 화면을 가른다.
 * 실패 [다시 시도하기]는 같은 사유로 바로 다시 요청하고, [취소]와 왼쪽 위 뒤로 가기는 마이페이지로 간다(PRD COMMON-04).
 * 사유 화면의 뒤로 가기만 브라우저 뒤로 가기다 — 실패 화면은 주소로 바로 들어왔어도 마이페이지로 가야 해서 [취소]와 같은 처리를 부른다.
 * 단계는 요청 상태와 확인 창으로 정한다(`toWithdrawStep`). 보내는 동안은 창을 닫지 않는다 — 버튼과 같이 Esc 도 막는다.
 * 사유 · 확인 창은 `WithdrawReasonForm`, 완료는 `WithdrawDone`(뒤로가기 없는 머리까지), 실패는 `WithdrawResult` 가 그린다.
 */
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { AppBar } from '@/components/app-bar/AppBar';
import { IconButton } from '@/components/icon-button/IconButton';
import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';
import type { WithdrawalReason } from '@/features/member/api/withdraw-member.schema';
import { useWithdrawMember } from '@/features/member/member-queries';
import { WithdrawDone } from '@/features/mypage/components/WithdrawDone';
import { WithdrawReasonForm } from '@/features/mypage/components/WithdrawReasonForm';
import { WithdrawResult } from '@/features/mypage/components/WithdrawResult';
import { toWithdrawStep } from '@/features/mypage/utils';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

export function WithdrawForm() {
  const router = useRouter();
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
      onError: closeConfirm,
    });
  };

  const handleCancel = () => router.push(ROUTES.mypage);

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
      {/* 앞 기록이 없으면 마이페이지로 — 들어오는 링크는 마이페이지 메뉴(`MypageMenu`)에만 있다 */}
      <BackPageHeader backHref={ROUTES.mypage}>회원탈퇴</BackPageHeader>
      <WithdrawReasonForm
        isConfirmOpen={isConfirmOpen}
        onConfirmOpenChange={handleConfirmOpenChange}
        isWithdrawing={withdraw.isPending}
        onWithdraw={handleWithdraw}
      />
    </>
  );
}
