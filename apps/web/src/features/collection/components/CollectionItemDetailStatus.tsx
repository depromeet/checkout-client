import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import type { ItemDetail } from '@/features/collection/api/get-item.schema';
import { CollectionItemRetry } from '@/features/collection/components/CollectionItemRetry';
import { detailNotice, detailRetryButton } from '@/features/collection/utils';

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
}

/**
 * 상세의 정리 상태 칸 — 공용 `InlineAlert`. 문구는 `detailNotice`, 아래 [다시 정리하기]는 `detailRetryButton`.
 * 시안: 정리 실패 일시적 오류 · 재시도 가능(2942:22063) · 5회 소진(2982:43844) · 원문 접근 제한(2947:23205) ·
 * 정리 한도 초과 당일(2947:23273) · 카테고리 있음(4056:22948), 링크만 저장됨(2942:21871).
 * 다시 정리하면 문구와 버튼이 바뀌어 `aria-live` 로 읽힌다.
 */
export function CollectionItemDetailStatus({
  item,
}: CollectionItemDetailStatusProps) {
  const notice = detailNotice(item);
  if (notice === null) return null;

  const retry = detailRetryButton(item);

  return (
    <InlineAlert
      role="status"
      title={notice.title}
      action={
        retry === null ? null : (
          <CollectionItemRetry itemId={item.itemId} state={retry} />
        )
      }
      className="mt-16"
    >
      {notice.description ?? undefined}
    </InlineAlert>
  );
}
