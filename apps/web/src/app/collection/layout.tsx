import { MemberGate } from '@/features/member/components/MemberGate';

// 컬렉션과 그 아래 화면(상세 등)은 로그인 · 가입 동의를 마친 회원만 본다(PRD 2절 흐름 · COMMON-03).
// 회원만 보는 화면 폴더는 레이아웃에 MemberGate 를 둔다 — 새 폴더를 만들 때도 같이
export default function CollectionLayout({
  children,
}: LayoutProps<'/collection'>) {
  return (
    <MemberGate>
      <main className="flex flex-1 flex-col">{children}</main>
    </MemberGate>
  );
}
