import Link from 'next/link';

import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import { CheckIcon } from '@/components/icons/CheckIcon';
import { PlusIcon } from '@/components/icons/PlusIcon';
import type { ItemFilter } from '@/features/collection/api/get-items.schema';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/lib/routes';

const EMPTY_COPY = {
  ALL: {
    icon: PlusIcon,
    title: '관심사로 채워볼까요?',
    description: '마음에 드는 정보를 담아두세요. 하나씩 정리해 둘게요.',
  },
  UNCONFIRMED: {
    icon: CheckIcon,
    title: '모아둔 정보를 모두 찾아봤어요.',
    description: null,
  },
  BOOKMARKED: {
    icon: BookmarkSimpleIcon,
    title: '아직 북마크한 정보가 없어요.',
    description: '북마크해 둔 정보는 언제든 여기서 꺼내볼 수 있어요.',
  },
} as const;

export function CollectionListEmpty({ filter }: { filter: ItemFilter }) {
  const { icon: Icon, title, description } = EMPTY_COPY[filter];
  return (
    <div className="flex flex-col items-center px-32 py-48 text-center">
      <span className="flex size-dimension-64 items-center justify-center rounded-full bg-fill-pressed text-text-neutral">
        <Icon className="size-dimension-28" />
      </span>
      <p className="pt-20 typo-headline-2-bold text-text-strong">{title}</p>
      {description === null ? null : (
        // ⚠️ C-56 예외: 북마크 0개 안내 본문 폭(147px, 3300:47652).
        <p
          className={cn(
            'max-w-full pt-4 typo-label-1-reading-regular text-balance break-keep text-text-alternative',
            filter === 'BOOKMARKED' && 'w-[147px]',
          )}
        >
          {description}
        </p>
      )}
      {filter === 'ALL' ? (
        <Link
          className="rounded-8 px-12 py-8 typo-label-1-normal-bold text-text-strong focus-visible:outline-2 focus-visible:outline-text-strong"
          href={ROUTES.import}
        >
          정보 가져오기
        </Link>
      ) : null}
    </div>
  );
}
