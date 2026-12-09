import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { processNotice } from '@/features/collection/utils';

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
}

export function CollectionItemDetailStatus({
  item,
}: CollectionItemDetailStatusProps) {
  const { process, failDescription } = processNotice(item);

  if (process === null && failDescription === null && !item.linkOnly)
    return null;

  return (
    <div
      className="mt-16 flex flex-col gap-4 rounded-12 bg-gray-50 px-16 py-12"
      role="status"
    >
      {process === null ? null : (
        <p className="typo-label-1-normal-bold text-gray-900">{process}</p>
      )}
      {failDescription === null ? null : (
        <p className="typo-label-2-regular text-gray-700">{failDescription}</p>
      )}
      {item.linkOnly ? (
        <>
          <p className="typo-label-1-normal-bold text-gray-900">
            링크만 저장된 자료예요
          </p>
          {item.memo === null ? (
            <p className="typo-label-2-regular text-gray-700">
              메모를 입력해야 챗봇으로 찾을 수 있어요
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
