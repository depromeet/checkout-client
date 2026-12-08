import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import {
  POLICY_EFFECTIVE_DATE,
  PRIVACY_POLICY_DOCUMENT,
} from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 개인정보 처리방침(COMMON-04) — 시안 `COMMON-04 / 개인정보 처리방침`(2869:41450). 마이페이지와 가입 동의가 같이 연다.
// 글은 시안 와이어프레임 그대로(시안 노트 "[미정]") — 정책 화면은 PRD COMMON-03 논의. 확정 글이 오면 `documents.ts` 만 바꾼다
export default function PrivacyPolicyPage() {
  return (
    <>
      <BackPageHeader>개인정보 처리방침</BackPageHeader>
      <PolicyDocumentBody
        meta={POLICY_EFFECTIVE_DATE}
        document={PRIVACY_POLICY_DOCUMENT}
      />
    </>
  );
}
