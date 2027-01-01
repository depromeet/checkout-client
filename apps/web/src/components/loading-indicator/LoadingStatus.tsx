import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';

/**
 * 화면을 받는 중 — 로딩 표시를 화면 가운데에 두고, 화면 낭독기에는 "불러오는 중"으로 알린다.
 * 회원 화면 첫 접근(내 정보를 받는 동안, `MemberGate`)과 그 뒤 화면마다의 첫 조회가 같이 써 공용에 둔다(#180).
 * 남은 자리가 아니라 화면을 기준으로 둔다 — 입구에서 첫 조회로 넘어가며 머리글 · 하단 탭이 나타나도 로딩 자리가 움직이지 않게(#356).
 * 바깥 칸은 남은 자리를 그대로 채워 하단 탭을 화면 아래에 둔다. 한 화면에 하나만 쓴다 — 영역 여럿이 쓰면 가운데에 겹친다.
 * 상세 전체 로딩 시안이 없어 이미 쓰는 표시를 따른다 — 그림은 시안 `Loading Indicator`, 크기는 상세에서 게시물을 불러오던 표시(24, 시안 2982:44035, 지금은 없는 화면),
 * 낭독 문구는 가져오기 목록 로딩(`ImportListLoading`)과 같다
 */
export function LoadingStatus() {
  return (
    <div role="status" className="flex-1">
      {/* 화면을 덮는 칸이라 머리글의 뒤로 가기 · 하단 탭을 막지 않게 누르기를 흘려보낸다 */}
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center">
        <LoadingIndicator size={24} />
      </div>
      {/* 낭독 문구는 상태 영역 안의 글자로 둔다 — 상태 영역은 안의 글을 읽어 알린다(이름만 달면 알리지 않는 낭독기가 있다).
          ⚠️ C-56 예외: 이 글자만 시스템 글꼴로 그린다 — 기본 글꼴(Pretendard)로 그리면 첫 화면이 한글 글꼴(83KB)을 JS 보다 먼저 받아
          느린 망에서 상세가 0.8초 늦게 떴다(#180, PR 미리보기 측정). 시스템 글꼴 토큰이 없어 값을 그대로 쓴다 */}
      <span className="sr-only font-[system-ui]">불러오는 중</span>
    </div>
  );
}
