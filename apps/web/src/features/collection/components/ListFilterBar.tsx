import { CheckIcon } from '@/components/icons/CheckIcon';
import { formatCount } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface ListFilterBarProps {
  /** 지금 거른 결과의 개수 */
  count: number;
  isUnconfirmedOnly: boolean;
  onUnconfirmedOnlyChange: (isUnconfirmedOnly: boolean) => void;
  /** 지금 보는 카테고리와 탭의 미확인 개수 — 0개면 켤 수 없다 (INSIGHT-02) */
  unconfirmedCount: number;
}

/** 목록 위 "N개"와 "미확인만 보기" (INSIGHT-04, 시안 5804:27948) */
export function ListFilterBar({
  count,
  isUnconfirmedOnly,
  onUnconfirmedOnlyChange,
  unconfirmedCount,
}: ListFilterBarProps) {
  return (
    <div className="flex items-center justify-between px-20 pt-16 pb-4">
      <p className="typo-label-1-normal-medium text-gray-700">
        {formatCount(count)}개
      </p>
      {/* 누를 자리를 넓히되 글자 자리는 그대로 — 안쪽 여백만큼 바깥으로 뺀다.
          누를 수 없으면 꺼진 모양 그대로 버튼 전체를 반투명하게 한다(디자인 답변 12/28) */}
      <button
        type="button"
        aria-pressed={isUnconfirmedOnly}
        disabled={!isUnconfirmedOnly && unconfirmedCount === 0}
        onClick={() => onUnconfirmedOnlyChange(!isUnconfirmedOnly)}
        className={cn(
          '-m-10 flex items-center gap-6 rounded-8 p-10 typo-label-2-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900 disabled:opacity-50',
          isUnconfirmedOnly ? 'text-primary-500' : 'text-gray-400',
        )}
      >
        <CheckIcon
          bold
          className={cn(
            'size-dimension-16',
            !isUnconfirmedOnly && 'text-gray-200',
          )}
        />
        미확인만 보기
      </button>
    </div>
  );
}
