/**
 * 저장물 0개 안내 (시안 INSIGHT-01 · 대시보드 — 저장물 0개). 문구는 시안이 정본이다.
 * 버튼은 두지 않는다 — 담기는 + 버튼(`CollectionAddFab`)으로 한다 (PRD 4-3 화면 상태, #419).
 */
export function CollectionDashboardEmpty() {
  return (
    <div className="flex flex-col items-center gap-4 px-32 pt-32 pb-24 text-center">
      <p className="typo-headline-2-bold text-gray-900">관심사로 채워볼까요?</p>
      <p className="typo-label-1-reading-regular text-gray-500">
        마음에 드는 정보를 담아두세요.
      </p>
    </div>
  );
}
