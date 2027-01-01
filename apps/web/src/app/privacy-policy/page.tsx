import { ListCell } from '@/components/list-cell/ListCell';
import { PolicyDocumentBody } from '@/features/consent/components/PolicyDocumentBody';
import { PRIVACY_POLICY_DOCUMENT } from '@/features/consent/documents';
import { PREVIOUS_PRIVACY_POLICY_PERIOD } from '@/features/consent/previous-privacy-policy';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 개인정보 처리방침(COMMON-04) — 시안 `COMMON-04 · 개인정보 처리방침 · 기본`(4383:8650). 마이페이지와 가입 동의가 같이 연다.
// ⚠️ 임시 — 맨 아래 이전 처리방침 줄은 시안에 없다. 13항이 이 페이지에서 볼 수 있게 둔다고 정해 공용 목록 줄로 둔다(#428).
export default function PrivacyPolicyPage() {
  return (
    <>
      {/* 앞 기록이 없으면 마이페이지로 — 서비스 이용약관과 같은 이유(들어오는 링크: 마이페이지 메뉴 · 가입 동의) */}
      <BackPageHeader backHref={ROUTES.mypage}>
        개인정보 처리방침
      </BackPageHeader>
      <PolicyDocumentBody
        meta={null}
        document={PRIVACY_POLICY_DOCUMENT}
        footer={
          // 목록 줄이 좌우 여백 20 을 갖고 있어 본문 여백을 걷는다
          <div className="-mx-20">
            <ListCell
              trailing="chevron"
              href={ROUTES.privacyPolicyPrevious}
              description={
                <span className="typo-label-1-normal-regular text-gray-500">
                  적용 기간: {PREVIOUS_PRIVACY_POLICY_PERIOD}
                </span>
              }
            >
              이전 개인정보 처리방침
            </ListCell>
          </div>
        }
      />
    </>
  );
}
