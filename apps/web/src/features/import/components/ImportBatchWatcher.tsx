'use client';

import { useQuery } from '@tanstack/react-query';

import {
  importQueries,
  useSyncBatchProgress,
} from '@/features/import/import-queries';
import { BATCH_POLL_INTERVAL_MS } from '@/features/import/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';

/**
 * 한 번에 담은 것이 정리 중이면 5초마다 진행 상황(I-8)을 받는다. 현황 · 목록 · 담는 중 화면을 옮겨도 이어지게 컬렉션 · 가져오기 레이아웃에 하나씩만 둔다.
 * 동의를 철회한 동안은 정리가 멈춰 있어 다시 받지 않는다. 받지 못해도 화면을 막지 않는 보조 조회라 `useQuery` 를 쓴다(C-17) — 그리는 것은 없다
 */
export function ImportBatchWatcher() {
  // 내 정보는 MemberGate 가 받는다 — 여기서는 캐시만 읽는다
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const canPoll = me !== undefined && !isAiConsentWithdrawn(me);
  useQuery({
    ...importQueries.currentBatch(),
    refetchInterval: ({ state }) =>
      canPoll &&
      state.data !== undefined &&
      state.data.batch !== null &&
      state.data.batch.status === 'PROCESSING'
        ? BATCH_POLL_INTERVAL_MS
        : false,
  });
  useSyncBatchProgress();
  return null;
}
