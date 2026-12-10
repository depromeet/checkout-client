'use client';

/**
 * 가져오기 탭을 보는 동안 확인할 카드를 5초마다(저장 직후 10초는 1초마다) 확인하고(스펙 I-5), 끝난 카드가 있으면 `onCompleted` 로 알린다 — 화면이 정리 완료 토스트를 띄운다.
 * 확인은 전체 목록의 카드로 한다 — 미분류 탭을 보고 있어도 이어진다. 목록을 그리는 쪽(`ImportList`)과 같은 캐시를 읽기만 하고, 받기 전 · 실패면 확인할 카드가 없다(C-17 예외 — 폴링 입력).
 * 외부 AI 전송 동의를 철회한 동안은 확인하지 않는다 — 정리가 멈춰 있다(스펙 6절 정리 상태 목록 2번). 다시 동의하면 내 정보가 바뀌어 다시 돈다.
 * 화면에 그리는 것은 없다. 부르는 쪽이 `QueryBoundary` 안에 둬 브라우저에서만 돈다(C-63) —
 * 상태 확인 쿼리의 처음 값 시각(`Date.now()`)을 서버에서 미리 그릴 때 읽으면 Next(cacheComponents)가 막는다.
 */
import {
  useInfiniteQuery,
  useMutationState,
  useQuery,
  useSuspenseQuery,
} from '@tanstack/react-query';

import {
  importMutationKeys,
  importQueries,
  useApplyImportStatus,
} from '@/features/import/import-queries';
import { pollingItemIds } from '@/features/import/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';

interface ImportStatusWatcherProps {
  /** 이번 확인으로 정리가 끝난 카드가 있을 때 — 끝난 저장물 ID */
  onCompleted: (itemIds: number[]) => void;
}

export function ImportStatusWatcher({ onCompleted }: ImportStatusWatcherProps) {
  const allItems = useInfiniteQuery(importQueries.items('ALL'));
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const pollingIds =
    allItems.data === undefined || isAiConsentWithdrawn(me)
      ? []
      : pollingItemIds(allItems.data.pages.flatMap((page) => page.items));
  // 마지막으로 링크를 저장한 시각 — 저장 직후 10초는 1초마다 확인한다. 뮤테이션 캐시가 만든 순서라 마지막이 가장 최근이다
  const lastSavedAt = useMutationState({
    filters: { mutationKey: importMutationKeys.save, status: 'success' },
    select: (mutation) => mutation.state.submittedAt,
  }).at(-1);
  useQuery(
    importQueries.status(
      pollingIds,
      lastSavedAt === undefined ? null : lastSavedAt,
    ),
  );
  useApplyImportStatus(onCompleted);
  return null;
}
