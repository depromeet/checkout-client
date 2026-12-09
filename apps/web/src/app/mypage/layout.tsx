import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { MemberGate } from '@/features/member/components/MemberGate';

// 마이페이지와 그 아래 화면은 로그인 · 가입 동의를 마친 회원만 본다(PRD COMMON-03 · 04).
// 회원만 보는 화면 폴더는 레이아웃에 MemberGate 를 실패 경계(QueryErrorBoundary) 안에 둔다(로딩은 입구가 안쪽을 가린 채 맡는다) — 새 폴더를 만들 때도 같이
export default function MypageLayout({ children }: LayoutProps<'/mypage'>) {
  return (
    <QueryErrorBoundary>
      <MemberGate>{children}</MemberGate>
    </QueryErrorBoundary>
  );
}
