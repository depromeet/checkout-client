interface ImportBatchBannerContentProps {
  title: string;
  description: string;
}

/** 진행 상황 배너의 그림과 글 — 담는 중(링크)과 끝난 뒤(버튼이 있는 칸)가 같이 쓴다 */
export function ImportBatchBannerContent({
  title,
  description,
}: ImportBatchBannerContentProps) {
  return (
    <>
      {/* ⚠️ 임시: 시안의 그림 자리가 비어 있어 회색 원으로 둔다 — 그림을 받으면 바꾼다 */}
      <span
        aria-hidden="true"
        className="size-dimension-48 shrink-0 rounded-full bg-gray-50"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-2">
        {/* 비율은 5초마다 바뀌어 읽지 않고, 담는 중 → 완료 · 실패로 바뀔 때만 알린다 */}
        <span
          aria-live="polite"
          className="typo-body-1-normal-bold text-gray-900"
        >
          {title}
        </span>
        <span className="typo-body-2-normal-medium text-primary-500">
          {description}
        </span>
      </span>
    </>
  );
}
