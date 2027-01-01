/**
 * 컬렉션 불러오기 실패 (PRD 4-3 화면 상태, 시안 `Empty State/Collection` 5804:29285 · 5804:28771).
 * 저장물 0개로 보이지 않게 실패를 따로 그린다. 현황 · 목록 · 상세가 같이 쓴다.
 */
import { Button } from '@/components/button/Button';
import { WarningCircleIcon } from '@/components/icons/WarningCircleIcon';

interface CollectionLoadErrorProps {
  onRetry: () => void;
}

export function CollectionLoadError({ onRetry }: CollectionLoadErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-20 px-20 pt-48 pb-80 text-center"
    >
      {/* 시안은 그림 자리(80)만 있고 그림이 정해지지 않았다 — 정해질 때까지 아이콘을 쓴다 */}
      <span className="flex size-80 items-center justify-center rounded-full bg-gray-50 text-gray-900">
        <WarningCircleIcon className="size-dimension-28" />
      </span>
      <div className="flex flex-col gap-4">
        <p className="typo-headline-2-bold text-gray-900">
          정보를 불러오지 못했어요.
        </p>
        <p className="typo-label-1-reading-regular text-gray-500">
          잠시 후 다시 시도해 주세요.
        </p>
      </div>
      <Button variant="action" size="medium" onClick={onRetry}>
        다시 불러오기
      </Button>
    </div>
  );
}
