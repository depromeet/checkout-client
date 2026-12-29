import { notFound } from 'next/navigation';

import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { PRIVACY_POLICY_DOCUMENT } from '@/features/consent/documents';
import { TERMS_CHANGE_EFFECTIVE_AT } from '@/features/consent/terms-change';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 시행 전인 바뀐 개인정보 처리방침 — 약관 변경 공지(`TermsChangeNotice`)만 연다(#405). 시행일을 정하기 전에는 없는 화면이다.
export default function UpcomingPrivacyPolicyPage() {
  if (TERMS_CHANGE_EFFECTIVE_AT === null) notFound();
  return (
    <>
      <BackPageHeader backHref={ROUTES.home}>
        변경된 개인정보 처리방침
      </BackPageHeader>
      <PolicyDocumentBody meta={null} document={PRIVACY_POLICY_DOCUMENT} />
    </>
  );
}
