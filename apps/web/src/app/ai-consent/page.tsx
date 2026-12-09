import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { AiConsentAgreedDate } from '@/features/consent/components/AiConsentAgreedDate';
import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { AI_CONSENT_DOCUMENT } from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 외부 AI 전송 동의 전문(COMMON-03) — 시안 `COMMON-03 / 외부 AI 처리 동의 전문`(2869:41328). 개인정보 및 데이터 관리와 가입 동의가 연다.
// 머리 문단 아래 "동의한 날"은 동의 상태(A-6)에서 받는다(PRD COMMON-03). 경계는 그 한 줄만 — 못 받아도 전문은 읽을 수 있다(C-63).
// 글은 시안 와이어프레임 그대로(시안 노트 "[미정] 내용 반영 아직 안 함") — 전문 내용은 PRD COMMON-03 "정책 화면과 함께 논의". 확정 글이 오면 `documents.ts` 만 바꾼다
export default function AiConsentPage() {
  return (
    <>
      <BackPageHeader>외부 AI 전송 동의</BackPageHeader>
      <PolicyDocumentBody
        meta={
          <QueryBoundary fallback={null}>
            <AiConsentAgreedDate />
          </QueryBoundary>
        }
        document={AI_CONSENT_DOCUMENT}
      />
    </>
  );
}
