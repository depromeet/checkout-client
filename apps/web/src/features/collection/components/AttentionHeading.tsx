import { formatCount } from '@/features/collection/utils';

interface AttentionHeadingProps {
  /** 두 묶음을 더한 개수 */
  count: number;
}

/** "확인이 필요한 정보" 목록의 제목 (PRD 4-1, 시안 5804:26960) */
export function AttentionHeading({ count }: AttentionHeadingProps) {
  return (
    <h1 className="px-20 pt-24 typo-heading-1-bold text-gray-850">
      <span className="block">확인이 필요한 정보가</span>{' '}
      <span className="block">
        <span className="text-primary-500">{formatCount(count)}개</span> 있어요
      </span>
    </h1>
  );
}
