/** 보낸 사람 · 기간에 맞는 링크가 없을 때 사이트 자리에 보인다 (시안 5200:12881) */
export function NoMatchingLinks() {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-6 rounded-12 border border-dashed border-gray-150 px-20 py-32 text-center"
    >
      <p className="typo-body-2-normal-bold text-gray-600">
        조건에 맞는 링크가 없어요
      </p>
      <p className="typo-label-1-normal-medium text-gray-400">
        기간을 늘리거나 보낸 사람을 &apos;전체&apos;로 바꿔 보세요.
      </p>
    </div>
  );
}
