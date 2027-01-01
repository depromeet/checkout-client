import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import {
  PREVIOUS_PRIVACY_POLICY_DOCUMENT,
  PREVIOUS_PRIVACY_POLICY_PERIOD,
} from '@/features/consent/previous-privacy-policy';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 이전 개인정보 처리방침 — 처리방침 맨 아래에서 연다(#428). 시안에 없어 처리방침 화면과 같은 모양으로 둔다.
export default function PreviousPrivacyPolicyPage() {
  return (
    <>
      <BackPageHeader backHref={ROUTES.privacyPolicy}>
        이전 개인정보 처리방침
      </BackPageHeader>
      {/* 적용 기간은 그때의 글이 아니라서 본문 밖에 둔다 */}
      <p className="px-20 pt-8 typo-body-1-reading-bold text-gray-800">
        적용 기간: {PREVIOUS_PRIVACY_POLICY_PERIOD}
      </p>
      <PolicyDocumentBody
        meta={null}
        document={PREVIOUS_PRIVACY_POLICY_DOCUMENT}
        footer={null}
      />
    </>
  );
}
