import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { CURRENT_PRIVACY_POLICY_DOCUMENT } from '@/features/consent/current-documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 개인정보 처리방침(COMMON-04) — 시안 `COMMON-04 / 개인정보 처리방침`(2869:41450). 마이페이지와 가입 동의가 같이 연다.
// 지금 시행 중인 글을 보인다 — 바뀐 글은 시행일까지 `/privacy-policy/upcoming`(#405).
export default function PrivacyPolicyPage() {
  return (
    <>
      {/* 앞 기록이 없으면 마이페이지로 — 서비스 이용약관과 같은 이유(들어오는 링크: 마이페이지 메뉴 · 가입 동의) */}
      <BackPageHeader backHref={ROUTES.mypage}>
        개인정보 처리방침
      </BackPageHeader>
      <PolicyDocumentBody
        meta={null}
        document={CURRENT_PRIVACY_POLICY_DOCUMENT}
      />
    </>
  );
}
