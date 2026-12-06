import { AiConsentAgreedDate } from '@/features/consent/components/AiConsentAgreedDate';
import { PolicyDocumentView } from '@/features/consent/components/PolicyDocumentView';
import { AI_CONSENT_DOCUMENT } from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 외부 AI 전송 동의 전문(COMMON-03) — 시안 `COMMON-03 / 외부 AI 처리 동의 전문`. 개인정보 및 데이터 관리와 가입 동의가 연다.
// 맨 위 "동의한 날"은 동의 상태(A-6)에서 받는다(PRD COMMON-03).
// 글은 시안 와이어프레임 그대로(시안 노트 "[미정] 내용 반영 아직 안 함") — 전문 내용은 PRD COMMON-03 "정책 화면과 함께 논의". 확정 글이 오면 `documents.ts` 만 바꾼다
export default function AiConsentPage() {
  return (
    <>
      <BackPageHeader>외부 AI 전송 동의</BackPageHeader>
      <PolicyDocumentView
        meta={<AiConsentAgreedDate />}
        document={AI_CONSENT_DOCUMENT}
      />
    </>
  );
}
