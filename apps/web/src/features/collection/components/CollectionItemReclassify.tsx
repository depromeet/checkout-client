import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { reclassifyNotice } from '@/features/collection/utils';

interface CollectionItemReclassifyProps {
  item: ItemDetail;
}

/**
 * 상세의 재분류 칸 (시안 "재분류 진행 중" · "재분류 결과 · 카테고리 못 찾음" · "재분류 · 하루 5회 소진").
 * 무엇을 보일지는 `reclassifyNotice` 가 정한다. 버튼은 분류 중 · 비활성만 그린다 — 누를 수 있는 버튼은 재분류 요청(S-9)과 함께 붙인다.
 * 시안 버튼 오른쪽의 "오늘 N회 남음" 은 S-3 에 남은 횟수가 없어 그리지 않는다.
 */
export function CollectionItemReclassify({
  item,
}: CollectionItemReclassifyProps) {
  const notice = reclassifyNotice(item);
  if (notice === null) return null;

  const [title, description] = notice.lines;

  return (
    <div
      role="status"
      className="mt-16 flex flex-col gap-12 rounded-12 bg-gray-50 px-16 py-12"
    >
      <p className="flex flex-col gap-4 text-gray-600">
        <span className="typo-label-2-bold">{title}</span>
        {description === undefined ? null : (
          <span className="typo-label-2-regular">{description}</span>
        )}
      </p>
      {notice.button === null ? null : (
        // ⚠️ C-43: 비활성 글자색(Gray 200)은 시안 값이라 바탕 대비가 4.5:1 에 못 미친다
        <button
          type="button"
          disabled
          className="flex h-dimension-48 items-center gap-4 rounded-12 border border-gray-150 bg-white px-16 typo-label-1-normal-bold text-gray-200 data-[loading]:text-gray-700"
          data-loading={notice.button === 'loading' ? '' : undefined}
        >
          {notice.button === 'loading' ? (
            <>
              <span
                aria-hidden="true"
                className="size-dimension-14 animate-spin rounded-full border-2 border-gray-200 border-t-secondary-500 motion-reduce:animate-none"
              />
              분류 중
            </>
          ) : (
            '다시 분류하기'
          )}
        </button>
      )}
    </div>
  );
}
