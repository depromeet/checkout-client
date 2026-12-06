'use client';

/**
 * 외부 AI 전송 동의 전문 맨 위 "동의한 날" — 동의 상태(A-6)의 외부 AI 전송 줄 `agreedAt`(PRD COMMON-03).
 * 철회해도 마지막으로 동의한 날을 보여 준다(개인정보 및 데이터 관리 카드와 같다).
 * 동의 기록이 없으면(가입 동의 중에 연 경우 · 예전 계정) 시안에 모양이 없어 비워 둔다. 불러오는 동안도 비운다.
 * 갈래가 `if` 한 줄씩이라 컴포넌트 시험은 두지 않는다 — 날짜 변환은 `formatDate` 시험이 맡는다.
 */
import { useTermsAgreements } from '@/features/member/member-queries';
import { formatDate } from '@/features/member/utils';

export function AiConsentAgreedDate() {
  const { data, error } = useTermsAgreements();

  if (error !== null)
    return (
      <span role="alert" className="text-foreground-negative-primary">
        {error.message}
      </span>
    );
  if (data === undefined || data.aiTransfer.agreedAt === null) return null;

  return `동의한 날 ${formatDate(data.aiTransfer.agreedAt)}`;
}
