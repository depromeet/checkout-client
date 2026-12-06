'use client';

/**
 * 개인정보 및 데이터 관리 — 동의 상태(A-6)를 받고, 창의 [철회하기]는 A-7, [동의하기]는 A-4(`AI_TRANSFER`)를 부른다.
 * 끝나면 내 정보 · 동의 상태를 다시 받아 화면이 바뀌고 창이 닫힌다. 창을 닫으면 저장 실패 문구를 지운다.
 * 그리기는 `ConsentSettingsView` 가 맡는다.
 */
import { useState } from 'react';

import { ConsentSettingsView } from '@/features/consent/components/ConsentSettingsView';
import {
  useAgreeTerms,
  useTermsAgreements,
  useWithdrawAiTransfer,
} from '@/features/member/member-queries';

export function ConsentSettings() {
  const { data, error } = useTermsAgreements();
  const withdraw = useWithdrawAiTransfer();
  const agree = useAgreeTerms();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const agreement = data === undefined ? undefined : data.aiTransfer;
  // 창이 열린 동안 실패한 쪽의 문구 — 닫으면 지운다
  const saveError = withdraw.error ?? agree.error;

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      withdraw.reset();
      agree.reset();
    }
  };

  const handleConfirm = () => {
    const onSuccess = () => handleDialogOpenChange(false);
    if (agreement === undefined) return;
    if (agreement.agreed) withdraw.mutate(undefined, { onSuccess });
    else agree.mutate(['AI_TRANSFER'], { onSuccess });
  };

  return (
    <ConsentSettingsView
      agreement={agreement}
      loadErrorMessage={error === null ? null : error.message}
      isDialogOpen={isDialogOpen}
      onDialogOpenChange={handleDialogOpenChange}
      isSaving={withdraw.isPending || agree.isPending}
      saveErrorMessage={saveError === null ? null : saveError.message}
      onConfirm={handleConfirm}
    />
  );
}
