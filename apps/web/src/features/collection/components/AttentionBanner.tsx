import Link from 'next/link';

import { CaretRightIcon } from '@/components/icons/CaretRightIcon';
import { formatCount } from '@/features/collection/utils';
import { ROUTES } from '@/lib/routes';

interface AttentionBannerProps {
  /** 1개 이상 — 0개면 부르는 쪽이 배너를 그리지 않는다 */
  count: number;
}

/**
 * "확인이 필요한 정보" 배너 — 누르면 그 목록으로 간다 (PRD 4-1, 시안 5804:26594).
 * ⚠️ 아직 화면에 붙이지 않았다. 그 목록 화면이 생기면 대시보드의 현황 아래에 둔다(#455)
 */
export function AttentionBanner({ count }: AttentionBannerProps) {
  return (
    <Link
      href={ROUTES.collectionAttention}
      className="flex h-[52px] items-center justify-between gap-8 rounded-12 bg-primary-50 px-16 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
    >
      <span className="typo-body-2-normal-medium text-gray-900">
        확인이 필요한 정보
      </span>{' '}
      <span className="flex items-center gap-2 typo-body-1-normal-bold text-primary-500">
        {formatCount(count)}개
        <CaretRightIcon className="size-dimension-18" />
      </span>
    </Link>
  );
}
