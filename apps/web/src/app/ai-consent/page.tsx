import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { AiConsentAgreedDate } from '@/features/consent/components/AiConsentAgreedDate';
import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { AI_CONSENT_DOCUMENT } from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 외부 AI 전송 동의 전문(COMMON-03) — 시안 `COMMON-03 / 외부 AI 처리 동의 전문`(2869:41328). 개인정보 및 데이터 관리와 가입 동의가 연다.
// 머리 문단 아래 "동의한 날"은 동의 상태(A-6)에서 받는다(PRD COMMON-03). 경계는 그 한 줄만 — 못 받아도 전문은 읽을 수 있다(C-17).
export default function AiConsentPage() {
  return (
    <>
      {/* 앞 기록이 없으면 개인정보 및 데이터 관리로 — 들어오는 링크는 그 화면의 [전문 보기](`ConsentCard`)와 가입 동의 두 곳이다.
          서비스 이용약관과 같은 이유로 늘 있는 쪽으로 보낸다 */}
      <BackPageHeader backHref={ROUTES.mypagePrivacy}>
        외부 AI 전송 동의
      </BackPageHeader>
      <PolicyDocumentBody
        meta={
          <QueryBoundary fallback={null}>
            <AiConsentAgreedDate />
          </QueryBoundary>
        }
        document={AI_CONSENT_DOCUMENT}
        footer={null}
      />
    </>
  );
}
