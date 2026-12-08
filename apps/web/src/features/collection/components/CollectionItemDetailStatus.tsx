import type {
  FailReason,
  ItemDetail,
} from '@/features/collection/api/get-item.schema';

const FAILURE_DESCRIPTION: Record<FailReason, string> = {
  TEMPORARY:
    '일시적인 오류로 정보를 가져오지 못했어요. 저장한 링크와 메모는 그대로 남아 있어요',
  ACCESS_DENIED: '공개되지 않은 페이지의 정보는 가져올 수 없어요',
  DAILY_LIMIT: '오늘의 정리 한도를 초과했어요',
};

function getProcessStatus(item: ItemDetail) {
  switch (item.processStatus) {
    case 'PENDING':
      return '정리 전';
    case 'PROCESSING':
      return '정리 중';
    case 'FAILED':
      return '정리 실패';
    case 'DONE':
      return null;
  }
}

function getReclassifyStatus(item: ItemDetail) {
  if (item.reclassify === 'IN_PROGRESS') return '분류 중';
  // 오류(기타로 둠) · 못 찾음(재료 없이 미분류) 모두 같은 안내 (PRD 4-1 '자동 분류 오류' 12/8 확정, spec S-3)
  if (item.reclassifyResult !== null)
    return '자동으로 분류하지 못했어요. 카테고리를 직접 선택해 주세요.';
  return null;
}

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
}

export function CollectionItemDetailStatus({
  item,
}: CollectionItemDetailStatusProps) {
  const process = getProcessStatus(item);
  const reclassify = getReclassifyStatus(item);
  const failDescription =
    item.failReason === null ? null : FAILURE_DESCRIPTION[item.failReason];

  if (process === null && !item.linkOnly && reclassify === null) return null;

  return (
    <div
      className="mt-12 flex flex-col gap-4 rounded-12 bg-fill-pressed px-16 py-12"
      role="status"
    >
      {process === null ? null : (
        <p className="typo-label-1-normal-bold text-text-strong">{process}</p>
      )}
      {failDescription === null ? null : (
        <p className="typo-label-2-regular text-text-neutral">
          {failDescription}
        </p>
      )}
      {item.linkOnly ? (
        <>
          <p className="typo-label-1-normal-bold text-text-strong">
            링크만 저장된 자료예요
          </p>
          {item.memo === null ? (
            <p className="typo-label-2-regular text-text-neutral">
              메모를 입력해야 챗봇으로 찾을 수 있어요
            </p>
          ) : null}
        </>
      ) : null}
      {reclassify === null ? null : (
        <p className="typo-label-2-regular text-text-neutral">{reclassify}</p>
      )}
    </div>
  );
}
