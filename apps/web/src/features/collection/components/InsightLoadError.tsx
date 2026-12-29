import { RefreshIcon } from '@/components/icons/RefreshIcon';

interface InsightLoadErrorProps {
  onRetry: () => void;
}

/**
 * 인사이트만 불러오지 못했을 때 — 자리는 그대로 둔다(디자인 답변 12/28).
 * ⚠️ 임시: 이 화면의 시안을 받기로 해, 그 전까지 문구는 불러오기 실패(PRD 4-3 화면 상태)를 쓰고 모양은 글자와 버튼만 둔다(#446)
 */
export function InsightLoadError({ onRetry }: InsightLoadErrorProps) {
  return (
    // ⚠️ C-56 예외: 인사이트 자리 높이 180px(시안 5804:26569)
    <div role="alert" className="h-[180px] px-20 pt-12">
      <p className="typo-headline-1-bold text-gray-900">
        정보를 불러오지 못했어요.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-8 flex items-center gap-4 typo-label-1-normal-medium text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
      >
        <RefreshIcon className="size-dimension-16" />
        다시 불러오기
      </button>
    </div>
  );
}
