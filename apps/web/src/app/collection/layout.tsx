import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { CollectionStatusWatcher } from '@/features/collection/components/CollectionStatusWatcher';
import { MemberGate } from '@/features/member/components/MemberGate';

// 컬렉션과 그 아래 화면(상세 등)은 로그인 · 가입 동의를 마친 회원만 본다(PRD 2절 흐름 · COMMON-03).
// 회원만 보는 화면 폴더는 레이아웃에 MemberGate 를 실패 경계(QueryErrorBoundary) 안에 둔다(로딩은 입구가 안쪽을 가린 채 맡는다) — 새 폴더를 만들 때도 같이. 틀(main)은 경계 밖
export default function CollectionLayout({
  children,
}: LayoutProps<'/collection'>) {
  return (
    <main className="flex flex-1 flex-col">
      <QueryErrorBoundary>
        <MemberGate>
          <QueryBoundary fallback={null}>
            <CollectionStatusWatcher />
          </QueryBoundary>
          {children}
        </MemberGate>
      </QueryErrorBoundary>
    </main>
  );
}
