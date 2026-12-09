/**
 * 컬렉션 불러오기 실패 (PRD 4-3 화면 상태 · 시안 "INSIGHT-02 · 불러오기 실패").
 * 저장물 0개로 보이지 않게 실패를 따로 그린다. 현황 · 목록이 같이 쓴다.
 */
import { RefreshIcon } from '@/components/icons/RefreshIcon';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';

interface CollectionLoadErrorProps {
  onRetry: () => void;
}

export function CollectionLoadError({ onRetry }: CollectionLoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-8 px-32 py-48 text-center"
    >
      <span className="flex size-dimension-64 items-center justify-center rounded-full bg-fill-pressed text-text-strong">
        <WarningCircleIcon className="size-dimension-28" />
      </span>
      <div className="flex flex-col gap-4 pt-8">
        <p className="typo-headline-2-bold text-text-strong">
          정보를 불러오지 못했어요.
        </p>
        <p className="typo-label-1-reading-regular text-text-alternative">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
      <button
        type="button"
        onClick={onRetry}
        className="mt-8 flex h-dimension-button-height-medium items-center gap-6 rounded-button-radius bg-inverse-bg px-20 typo-label-1-normal-bold text-inverse-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong"
      >
        <RefreshIcon className="size-dimension-18" />
        다시 불러오기
      </button>
    </div>
  );
}
