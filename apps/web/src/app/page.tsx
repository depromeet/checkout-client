import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { MemberGate } from '@/features/member/components/MemberGate';
import { FirstScreenRedirect } from '@/features/navigation/components/FirstScreenRedirect';

// 첫 화면은 저장물이 있으면 채팅, 없으면 컬렉션이다 (PRD COMMON-06) — 이 주소는 어느 쪽인지 가르기만 한다.
// 회원만 본다 — 로그인 안 된 사람은 proxy 가 로그인 화면으로, 가입 동의가 남은 회원은 입구가 가입 동의로 보낸다
export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <QueryErrorBoundary>
        <MemberGate>
          <FirstScreenRedirect />
        </MemberGate>
      </QueryErrorBoundary>
    </main>
  );
}
