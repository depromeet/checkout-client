/**
 * "동의한 날" 그리기 — 외부 AI 전송 동의 줄(A-6)의 `agreedAt`(PRD COMMON-03).
 * 철회해도 마지막으로 동의한 날을 보여 준다(개인정보 및 데이터 관리 카드와 같다).
 * 동의 기록이 없으면(가입 동의 중에 연 경우 · 예전 계정) 시안에 모양이 없어 비워 둔다. 불러오는 동안도 비운다.
 */
import type { TermsAgreementStatus } from '@/features/member/api/get-terms-agreements.schema';
import { formatDate } from '@/features/member/utils';

interface AiConsentAgreedDateViewProps {
  /** 외부 AI 전송 동의 줄 — 받기 전이면 undefined */
  agreement: TermsAgreementStatus | undefined;
  /** 불러오기 실패 문구 — 실패가 아니면 null */
  errorMessage: string | null;
}

export function AiConsentAgreedDateView({
  agreement,
  errorMessage,
}: AiConsentAgreedDateViewProps) {
  if (errorMessage !== null)
    return (
      <span role="alert" className="text-foreground-negative-primary">
        {errorMessage}
      </span>
    );
  if (agreement === undefined || agreement.agreedAt === null) return null;

  return `동의한 날 ${formatDate(agreement.agreedAt)}`;
}
