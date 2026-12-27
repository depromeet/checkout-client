import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';
import { CheckIcon } from '@/components/icons/CheckIcon';
import type { ItemFilter } from '@/lib/api/get-items.schema';
import { cn } from '@/lib/cn';

const EMPTY_COPY = {
  ALL: {
    // 담기는 첫 화면의 + 버튼으로만 한다 — 누를 수 없는 + 그림이 버튼처럼 보이지 않게 두지 않는다(PRD INSIGHT-04, #419)
    icon: null,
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
      {Icon === null ? null : (
        <span className="flex size-dimension-64 items-center justify-center rounded-full bg-gray-50 text-gray-700">
          <Icon className="size-dimension-28" />
        </span>
      )}
      <p className="pt-20 typo-headline-2-bold text-gray-900">{title}</p>
      {description === null ? null : (
        // ⚠️ C-56 예외: 북마크 0개 안내 본문 폭(147px, 3300:47652).
        <p
          className={cn(
            'max-w-full pt-4 typo-label-1-reading-regular text-balance break-keep text-gray-500',
            filter === 'BOOKMARKED' && 'w-[147px]',
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
