import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { TERMS_DOCUMENT } from '@/features/consent/documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';

// 서비스 이용약관(COMMON-04) — 시안 `COMMON-04 / 서비스 이용약관`(2869:41418). 마이페이지와 가입 동의가 같이 연다.
export default function TermsPage() {
  return (
    <>
      <BackPageHeader>서비스 이용약관</BackPageHeader>
      <PolicyDocumentBody meta={null} document={TERMS_DOCUMENT} />
    </>
  );
}
