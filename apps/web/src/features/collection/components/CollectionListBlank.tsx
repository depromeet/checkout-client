import { BookmarkSimpleIcon } from '@/components/icons/BookmarkSimpleIcon';

const EMPTY_TAB_TEXT = {
  LINK: '아직 담은 링크가 없어요.',
  IMAGE: '아직 담은 이미지가 없어요.',
} as const;

interface CollectionListBlankProps {
  /** 비어 있는 탭, 또는 북마크 목록 */
  kind: 'LINK' | 'IMAGE' | 'BOOKMARKED';
}

/**
 * 새 목록의 빈 화면 (PRD 4-3 화면 상태, 시안 5804:29297 · 5804:28035). 담기 버튼은 두지 않는다 — 대시보드에서만 담는다.
 * 시안 `Empty State/Collection` 은 아래 여백(80)이 위(48)보다 커서 남은 자리의 가운데보다 조금 위에 온다
 */
export function CollectionListBlank({ kind }: CollectionListBlankProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-20 pt-48 pb-80 text-center">
      {kind === 'BOOKMARKED' ? (
        <>
          {/* 시안은 그림 자리(80)만 있고 그림이 정해지지 않았다 — 지금 북마크 0개 화면의 아이콘을 쓴다 */}
          <span className="flex size-80 items-center justify-center rounded-full bg-gray-50 text-gray-700">
            <BookmarkSimpleIcon className="size-dimension-28" />
          </span>
          <p className="pt-20 typo-headline-2-bold text-gray-900">
            아직 북마크한 정보가 없어요.
          </p>
          <p className="pt-4 typo-label-1-reading-regular text-gray-500">
            <span className="block">북마크해 둔 정보는 언제든</span>{' '}
            <span className="block">여기서 꺼내볼 수 있어요.</span>
          </p>
        </>
      ) : (
        <p className="typo-label-1-reading-regular text-gray-500">
          {EMPTY_TAB_TEXT[kind]}
        </p>
      )}
    </div>
  );
}
