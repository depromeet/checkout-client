/**
 * 저장물 0개 안내 (시안 INSIGHT-01 · 대시보드 — 저장물 0개). 문구는 시안이 정본이다.
 * [첫 링크 담기]는 아래 [정보 가져오기]와 기능이 겹쳐 두지 않는다 (OQ-41, 디자인 답변).
 */
export function CollectionDashboardEmpty() {
  return (
    <div className="flex flex-col items-center gap-4 px-32 pt-32 pb-24 text-center">
      <p className="typo-headline-2-bold text-text-strong">
        관심사로 채워볼까요?
      </p>
      <p className="typo-label-1-reading-regular text-text-alternative">
        마음에 드는 정보를 담아두세요.
      </p>
    </div>
  );
}
