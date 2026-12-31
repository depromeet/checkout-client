import Link from 'next/link';

import { formatCount } from '@/features/collection/utils';
import { ROUTES } from '@/lib/routes';

interface CountCardsProps {
  /** 불러오는 동안에는 null — 이름만 보이고 숫자 자리를 비운다. 누르면 그때도 목록으로 간다 */
  counts: { total: number; bookmarked: number } | null;
}

const CARDS = [
  { key: 'total', title: '전체', href: ROUTES.collectionAll },
  { key: 'bookmarked', title: '북마크', href: ROUTES.collectionBookmarked },
] as const;

/** 현황 카드 — 전체와 북마크 개수 (INSIGHT-03, 시안 5804:26587) */
export function CountCards({ counts }: CountCardsProps) {
  return (
    <nav aria-label="현황" className="grid grid-cols-2 gap-12">
      {CARDS.map(({ key, title, href }) => (
        <Link
          key={key}
          href={href}
          className="flex h-[52px] items-center justify-between gap-8 rounded-8 bg-gray-50 px-16 text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900"
        >
          <span className="typo-body-2-normal-medium">{title}</span>{' '}
          {counts === null ? null : (
            <span className="typo-body-1-normal-bold">
              {formatCount(counts[key])}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );
}
