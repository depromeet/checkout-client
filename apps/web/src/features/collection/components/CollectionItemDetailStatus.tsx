import type { ReactNode } from 'react';

import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import { RetryAction } from '@/components/retry-action/RetryAction';
import { CollectionItemRetry } from '@/features/collection/components/CollectionItemRetry';
import { detailNotice, detailStatusButton } from '@/features/collection/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';

interface CollectionItemDetailStatusProps {
  item: ItemDetail;
  /** 인스타그램 · X 게시물 임베드를 불러오지 못했다 — 문구는 `detailNotice` 가 정한다 */
  embedFailed: boolean;
  /** 동의를 철회했으면 [다시 정리하기]를 누르면 안내 창 (COMMON-03) */
  consentWithdrawn: boolean;
  onConsentRequired: () => void;
}

/**
 * 상세의 정리 상태 칸 — 공용 `InlineAlert`. 문구는 `detailNotice`, 아래 버튼은 `detailStatusButton`.
 * 시안: 정리 실패 일시적 오류 · 재시도 가능(2942:22063) · 5회 소진(2982:43844) · 원문 접근 제한(2947:23205) ·
 * 정리 한도 초과 당일(2947:23273) · 카테고리 있음(4056:22948) · 메모를 저장한 뒤 자동 분류(2982:47152),
 * 링크만 저장됨(2942:21871) · 임베드 실패(2982:44870).
 * 메모 자동 분류 중에는 [다시 정리하기] 대신 누를 수 없는 [분류 중] — 재분류 한도에 세지 않아 남은 횟수는 없다(#250 · #266).
 * 다시 정리하면 문구와 버튼이 바뀌어 `aria-live` 로 읽힌다.
 */
export function CollectionItemDetailStatus({
  item,
  embedFailed,
  consentWithdrawn,
  onConsentRequired,
}: CollectionItemDetailStatusProps) {
  const notice = detailNotice(item, { embedFailed });
  if (notice === null) return null;

  const button = detailStatusButton(item);
  let action: ReactNode = null;
  if (button === 'classifying') {
    action = (
      <RetryAction disabled aria-busy>
        분류 중
      </RetryAction>
    );
  } else if (button !== null) {
    action = (
      <CollectionItemRetry
        itemId={item.itemId}
        state={button}
        hasCategory={item.category !== null}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
      />
    );
  }

  return (
    <InlineAlert
      role="status"
      title={notice.title}
      action={action}
      className="mt-16"
    >
      {notice.description ?? undefined}
    </InlineAlert>
  );
}
