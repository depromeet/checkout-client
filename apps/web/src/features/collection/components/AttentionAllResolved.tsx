'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { useNotifyAllResolved } from '@/features/collection/components/CollectionReturnToast';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

/** 마지막 카드가 흐려진 뒤 떠날 때까지 (시안 모션 6889:13611) */
const LEAVE_DELAY_MS = 160;

interface AttentionAllResolvedProps {
  /** 마지막 카드가 흐려지는 중인가 — 다 흐려진 뒤에 떠난다 */
  isFading: boolean;
  /** 담기 결과에서 들어왔나 — 앞 화면이 컬렉션이 아니라 결과다 */
  isFromBatchResult: boolean;
}

/** 확인이 필요한 정보가 하나도 남지 않았다 — 컬렉션으로 옮기고 거기서 "모두 확인했어요."를 띄운다 (PRD 4-1) */
export function AttentionAllResolved({
  isFading,
  isFromBatchResult,
}: AttentionAllResolvedProps) {
  const router = useRouter();
  const notifyAllResolved = useNotifyAllResolved();

  // ⚠️ C-18 예외: 마지막 정보는 상세에서 해결하거나 정리가 끝나서 빠지기도 해 옮길 핸들러 · 콜백이 없다.
  // 미뤘다가 정리 함수에서 취소해, StrictMode 이중 실행이나 다시 들어와 새로 받는 동안에는 떠나지 않는다(`CollectionMissingItem` 과 같다).
  // 안내 창을 읽는 중이면 창이 쌓은 기록부터 걷는다 — 그대로 뒤로 가면 창만 닫히고 빈 화면에 남는다
  useEffect(() => {
    const task = window.setTimeout(
      () => {
        leaveModalHistory(() => {
          // 뒤로 가면 담기 결과가 나온다 — 어디서 들어왔든 컬렉션으로 옮긴다
          if (isFromBatchResult) router.replace(ROUTES.collection);
          else goBackOrReplace(router, ROUTES.collection);
        });
        notifyAllResolved();
      },
      isFading ? LEAVE_DELAY_MS : 0,
    );
    return () => window.clearTimeout(task);
  }, [isFading, isFromBatchResult, notifyAllResolved, router]);

  return <div aria-busy="true" className="flex-1" />;
}
