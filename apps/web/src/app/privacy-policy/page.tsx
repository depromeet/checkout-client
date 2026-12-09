import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { PRIVACY_POLICY_DOCUMENT } from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 개인정보 처리방침(COMMON-04) — 시안 `COMMON-04 / 개인정보 처리방침`(2869:41450). 마이페이지와 가입 동의가 같이 연다.
export default function PrivacyPolicyPage() {
  return (
    <>
      <BackPageHeader>개인정보 처리방침</BackPageHeader>
      <PolicyDocumentBody meta={null} document={PRIVACY_POLICY_DOCUMENT} />
    </>
  );
}
