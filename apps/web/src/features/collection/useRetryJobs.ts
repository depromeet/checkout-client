import { useEffect, useEffectEvent, useState } from 'react';

import { matchQuery, useQueryClient } from '@tanstack/react-query';

import { collectionQueries } from '@/features/collection/collection-queries';
import {
  advanceRetryJobs,
  type AttentionPages,
  isRetryJobSettled,
  type RetryJob,
  type RetryOutcome,
  retryOutcome,
} from '@/features/collection/utils';

/**
 * "확인이 필요한 정보"에서 누른 다시 정리를 끝날 때까지 지켜보고, 모두 끝나면 `onSettled` 로 결과를 한 번 준다 (PRD 4-1).
 * 목록의 새 응답마다 본다 — 쿼리 캐시의 받음 알림을 구독한다(C-18). 받지 못한 동안에는 끝났다고 판단하지 않는다.
 * 상세에 다녀와도 이어서 본다. 그사이 상세에서 지웠거나 메모 · 카테고리를 넣어 빠진 것은 결과로 세지 않는다(`advanceRetryJobs`)
 */
export function useRetryJobs(
  batchId: number | null,
  onSettled: (outcome: RetryOutcome) => void,
) {
  const queryClient = useQueryClient();
  const [jobs, setJobs] = useState<RetryJob[]>([]);

  const handleReceived = useEffectEvent(
    (before: AttentionPages, after: AttentionPages) => {
      const summary = queryClient.getQueryData(
        collectionQueries.summary().queryKey,
      );
      const inProgressCount =
        summary === undefined ? 0 : summary.inProgressCount;
      const next = advanceRetryJobs(jobs, before, after);
      const settled = next.filter((job) =>
        isRetryJobSettled(job, after, inProgressCount),
      );
      setJobs(next.filter((job) => !settled.includes(job)));
      const outcome = retryOutcome(settled);
      if (outcome.done + outcome.failed > 0) onSettled(outcome);
    },
  );

  useEffect(() => {
    const { queryKey } = collectionQueries.attention('RETRY', batchId);
    let before = queryClient.getQueryData(queryKey);
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'success') return;
      if (!matchQuery({ queryKey, exact: true }, event.query)) return;
      const after = queryClient.getQueryData(queryKey);
      // 직접 고친 값(`manual`)은 서버 응답이 아니라 다음에 견줄 값으로만 쓴다
      if (
        event.action.manual !== true &&
        before !== undefined &&
        after !== undefined
      )
        handleReceived(before, after);
      before = after;
    });
  }, [queryClient, batchId]);

  // 하나씩 누른 것과 [전체 다시 정리]가 겹치면 이미 지켜보는 저장물은 빼고 더한다 — 두 번 세지 않게
  const watch = (job: RetryJob) =>
    setJobs((current) => {
      const watched = current.flatMap(({ itemIds }) => itemIds);
      const itemIds = job.itemIds.filter((itemId) => !watched.includes(itemId));
      return [...current, { ...job, itemIds }];
    });

  return { jobs, watch };
}
