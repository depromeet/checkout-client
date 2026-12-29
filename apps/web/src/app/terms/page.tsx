import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { CURRENT_TERMS_DOCUMENT } from '@/features/consent/current-documents';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 서비스 이용약관(COMMON-04) — 시안 `COMMON-04 / 서비스 이용약관`(2869:41418). 마이페이지와 가입 동의가 같이 연다.
// 지금 시행 중인 글을 보인다 — 바뀐 글은 시행일까지 `/terms/upcoming`(#405).
export default function TermsPage() {
  return (
    <>
      {/* 앞 기록이 없으면 마이페이지로 — 들어오는 링크는 마이페이지 메뉴와 가입 동의 두 곳인데 주소만으로는 어디서 왔는지 모른다.
          가입 동의는 한 번 지나는 화면이라 늘 있는 마이페이지로 보낸다 — 가입 동의가 남은 회원은 회원 입구(MemberGate)가 가입 동의로 보낸다 */}
      <BackPageHeader backHref={ROUTES.mypage}>서비스 이용약관</BackPageHeader>
      <PolicyDocumentBody meta={null} document={CURRENT_TERMS_DOCUMENT} />
    </>
  );
}
