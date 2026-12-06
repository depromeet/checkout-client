'use client';

/** 외부 AI 전송 동의 전문 맨 위 "동의한 날" — 동의 상태(A-6)를 받아 `AiConsentAgreedDateView` 로 그린다 */
import { AiConsentAgreedDateView } from '@/features/consent/components/AiConsentAgreedDateView';
import { useTermsAgreements } from '@/features/member/member-queries';

export function AiConsentAgreedDate() {
  const { data, error } = useTermsAgreements();

  return (
    <AiConsentAgreedDateView
      agreement={data === undefined ? undefined : data.aiTransfer}
      errorMessage={error === null ? null : error.message}
    />
  );
}
