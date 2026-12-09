/**
 * 마이페이지 메뉴 — 시안 `COMMON-04 / 마이페이지` 의 두 묶음 · 순서 · 이름 그대로, 줄은 공용 `ListCell`(Trailing=Chevron).
 * "고객센터 · 문의"는 외부 링크로 가는 줄(PRD COMMON-04 확정)인데 주소가 PRD 논의라, 버튼 줄만 두고 누르면 아무 일도 없다.
 * 주소가 정해지면 새 탭 외부 링크(`rel="noopener noreferrer"`, C-53)로 바꾼다.
 * 카드는 시안 `2878:9343` 값: 흰 바탕 · 모서리 12 · 위아래 8 · 카드 사이 16(화면 좌우 20 은 부르는 쪽).
 * 줄 안쪽 여백은 `ListCell` 이 갖고, 카드는 눌림 바탕이 모서리 밖으로 나가지 않게 자른다.
 */
import { ListCell } from '@/components/list-cell/ListCell';
import { LogoutMenuItem } from '@/features/mypage/components/LogoutMenuItem';
import { ROUTES } from '@/lib/routes';

const ACCOUNT_MENU = [
  { href: ROUTES.mypageAccount, label: '계정 정보' },
  { href: ROUTES.mypagePrivacy, label: '개인정보 및 데이터 관리' },
  { href: ROUTES.terms, label: '서비스 이용약관' },
  { href: ROUTES.privacyPolicy, label: '개인정보 처리방침' },
] as const;

const CARD_CLASS = 'flex flex-col overflow-hidden rounded-12 bg-white py-8';

export function MypageMenu() {
  return (
    <div className="flex flex-col gap-16">
      <ul className={CARD_CLASS}>
        {ACCOUNT_MENU.map((item) => (
          <li key={item.href}>
            <ListCell trailing="chevron" href={item.href}>
              {item.label}
            </ListCell>
          </li>
        ))}
        <li>
          <ListCell trailing="chevron">고객센터 · 문의</ListCell>
        </li>
      </ul>
      <ul className={CARD_CLASS}>
        <li>
          <LogoutMenuItem />
        </li>
        <li>
          <ListCell trailing="chevron" href={ROUTES.mypageWithdraw}>
            회원탈퇴
          </ListCell>
        </li>
      </ul>
    </div>
  );
}
