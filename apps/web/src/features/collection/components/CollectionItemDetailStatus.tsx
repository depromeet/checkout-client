import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { processNotice } from '@/features/collection/utils';

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
}

/**
 * 상세의 정리 상태 안내 칸. 굵은 첫 줄 + 설명, 글자는 모두 Gray 600.
 * 링크만 저장된 자료의 문구는 시안(2942:21871)을 따른다.
 */
export function CollectionItemDetailStatus({
  item,
}: CollectionItemDetailStatusProps) {
  const { process, failDescription } = processNotice(item);

  if (process === null && failDescription === null && !item.linkOnly)
    return null;

  return (
    <div
      className="mt-16 flex flex-col gap-4 rounded-12 bg-gray-0 px-16 py-12 text-gray-600"
      role="status"
    >
      {process === null ? null : <p className="typo-label-2-bold">{process}</p>}
      {failDescription === null ? null : (
        <p className="typo-label-2-regular">{failDescription}</p>
      )}
      {item.linkOnly ? (
        <>
          <p className="typo-label-2-bold">링크만 담아둔 정보예요.</p>
          {item.memo === null ? (
            <p className="typo-label-2-regular">
              메모를 입력해야 챗봇으로 찾을 수 있어요
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
