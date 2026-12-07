/** 저장물 0개 안내. OQ-41의 첫 링크 담기 노출 여부는 논의 중이다. */
export function CollectionDashboardEmpty() {
  return (
    <div className="flex flex-col items-center gap-4 px-32 pt-32 text-center">
      <p className="typo-headline-2-bold text-text-strong">
        관심사로 채워볼까요?
      </p>
      <p className="typo-label-1-reading-regular text-text-alternative">
        마음에 드는 정보를 담아두세요.
        <br />
        하나씩 정리해 둘게요.
      </p>
    </div>
  );
}
