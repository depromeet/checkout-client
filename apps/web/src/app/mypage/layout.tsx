import { MemberGate } from '@/features/member/components/MemberGate';

// 마이페이지와 그 아래 화면은 로그인 · 가입 동의를 마친 회원만 본다(PRD COMMON-03 · 04).
// 회원만 보는 화면 폴더는 레이아웃에 MemberGate 를 둔다 — 새 폴더를 만들 때도 같이
export default function MypageLayout({ children }: LayoutProps<'/mypage'>) {
  return <MemberGate>{children}</MemberGate>;
}
