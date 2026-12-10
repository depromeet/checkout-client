'use client';

import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { RetryAction } from '@/components/retry-action/RetryAction';
import { useReclassifyItem } from '@/features/collection/collection-queries';
import { CollectionReclassifyRemaining } from '@/features/collection/components/CollectionReclassifyRemaining';
import {
  isMemoAutoClassifying,
  reclassifyNotice,
} from '@/features/collection/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';

interface CollectionItemReclassifyProps {
  item: ItemDetail;
  consentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 상세가 안내 창을 띄운다 */
  onConsentRequired: () => void;
}

/**
 * 상세의 재분류 칸 — 공용 `InlineAlert` 아래 `RetryAction` [다시 분류하기]와 "오늘 N회 남음" (PROCESS-02, spec S-3 `reclassify` · S-9).
 * 시안: 정리 완료 · 미분류(2950:23341) · 메모가 바뀌지 않음(2955:34855) · 재분류 진행 중(2982:46877) · 5회 소진(2982:43285).
 * 무엇을 보일지는 `reclassifyNotice` 가 정한다. 누르면 S-9 — 보내는 동안과 재분류 중(`loading`)은 돌아가는 표시와 "분류 중".
 * ⚠️ C-25 예외: 실패하면 상세 · 한도를 다시 받아 바뀐 상태(한도 소진 · 이미 재분류 중)를 그리고 따로 알리지 않는다 —
 * 같은 칸의 [다시 정리하기](`CollectionItemRetry`)와 같다. 네트워크 실패처럼 상태가 그대로면 버튼만 다시 켜진다.
 * 동의를 철회한 동안은 재분류하지 않고 안내 창을 띄운다 — 버튼은 숨기지 않는다(COMMON-03). 모르고 보냈다가 403 이 와도 같다.
 * 남은 횟수는 따로 받는 한도(I-4)라, 받지 못해도 버튼은 쓸 수 있게 경계를 따로 둔다(C-63).
 * 정리 실패 저장물의 메모 자동 분류 중에는 남은 횟수를 보이지 않는다 — 재분류 한도에 세지 않는다(S-6, #246).
 */
export function CollectionItemReclassify({
  item,
  consentWithdrawn,
  onConsentRequired,
}: CollectionItemReclassifyProps) {
  const reclassifyItem = useReclassifyItem(item.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const notice = reclassifyNotice(item);
  if (notice === null) return null;

  const [title, description] = notice.lines;
  const shown = reclassifyItem.isPending ? 'loading' : notice.button;
  const isLoading = shown === 'loading';

  const handleReclassify = () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    reclassifyItem.mutate(undefined, {
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
      },
    });
  };

  return (
    <InlineAlert
      role="status"
      title={title}
      action={
        shown === null ? null : (
          <RetryAction
            disabled={shown !== 'enabled'}
            aria-busy={isLoading}
            remaining={
              isMemoAutoClassifying(item) ? undefined : (
                <QueryBoundary fallback={null} renderError={() => null}>
                  <CollectionReclassifyRemaining />
                </QueryBoundary>
              )
            }
            onClick={handleReclassify}
          >
            {isLoading ? '분류 중' : '다시 분류하기'}
          </RetryAction>
        )
      }
      className="mt-16"
    >
      {description}
    </InlineAlert>
  );
}
