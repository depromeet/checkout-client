import { CategoryShelfCard } from '@/features/collection/components/CategoryShelfCard';
import { shelfCategories } from '@/features/collection/utils';
import type { SummaryCategory } from '@/lib/api/get-item-summary.schema';

interface CategoryShelfProps {
  /** S-1 이 준 그대로 — 0개인 카테고리도 들어 있다 */
  categories: SummaryCategory[];
  /** 전체 저장물 개수 — 보일 카테고리가 없을 때 0개인지 모두 정리 중인지 가른다 */
  totalCount: number;
}

// 시안(5971:28214) 제목에는 마침표가 없다 — 문장형 안내는 마침표를 붙인다(디자인 답변 12/9, PRD 4-3 화면 상태)
const EMPTY_NOTICE = {
  title: '+를 눌러 정보를 담아 보세요.',
  description: '담은 정보는 카테고리별로 진열해 드려요.',
};
const ORGANIZING_NOTICE = {
  title: '정보를 정리하고 있어요.',
  description: '정리가 끝나면 카테고리별로 진열해 드릴게요.',
};

/** 카테고리 진열대 (INSIGHT-03, 시안 5804:26601 · 5804:26604) */
export function CategoryShelf({ categories, totalCount }: CategoryShelfProps) {
  const shelf = shelfCategories(categories);
  const notice = totalCount === 0 ? EMPTY_NOTICE : ORGANIZING_NOTICE;

  return (
    <section aria-label="카테고리">
      <h2 className="px-20 py-16 typo-headline-1-bold text-gray-850">
        카테고리
      </h2>
      {shelf.length === 0 ? (
        // ⚠️ C-56 예외: 시안 5971:28214 의 안내 자리(제목 줄 아래 128px)
        <div className="flex flex-col items-center gap-4 px-32 pt-[128px] pb-80 text-center">
          <p className="typo-headline-2-bold text-gray-900">{notice.title}</p>
          <p className="typo-label-1-reading-regular text-gray-500">
            {notice.description}
          </p>
        </div>
      ) : (
        <ul className="mx-20 grid grid-cols-2 gap-20 rounded-12 bg-gray-0 p-20">
          {shelf.map((category) => (
            <li key={category.code} className="min-w-0">
              <CategoryShelfCard category={category} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
