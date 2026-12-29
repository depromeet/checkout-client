'use client';

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutationState,
  useQuery,
} from '@tanstack/react-query';

import {
  importMutationKeys,
  importQueries,
  useApplyImportStatus,
} from '@/features/import/import-queries';
import { pollingItemIds } from '@/features/import/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import type { ImportItemsPage } from '@/lib/api/get-import-items.schema';

type ImportPages = InfiniteData<ImportItemsPage>;

/** 받은 목록에서 상태를 확인할 카드의 ID. 아직 받지 못했으면 없다 */
function toPollingIds(data: ImportPages | undefined) {
  return data === undefined
    ? []
    : pollingItemIds(data.pages.flatMap((page) => page.items));
}

interface ImportTabProps {
  source: 'import';
  onCompleted: (itemIds: number[]) => void;
}

interface CollectionProps {
  source: 'collection';
}

/**
 * I-5 정리 상태 확인. 전체 목록(I-2)을 받아 정리 중인 카드를 찾는다 — 가져오기에서는 미분류를 보는 동안에도 받고, 저장 직후에는 빠르게 확인한다.
 * 컬렉션에서도 직접 받는다. 하단 탭에 가져오기가 없어, 그 화면이 받아 둔 목록에 기대면 컬렉션에서 담은 링크를 놓친다(#408).
 * 목록이나 내 정보가 없으면 확인하지 않는다(C-17). 내 정보는 MemberGate 가 받는다.
 * 처음 확인할 시각을 브라우저에서 읽도록 QueryBoundary 안에 둔다.
 */
export function ImportStatusWatcher(props: ImportTabProps | CollectionProps) {
  const isImport = props.source === 'import';
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const canCheck =
    me !== undefined && !me.termsAgreementRequired && !isAiConsentWithdrawn(me);
  // 컬렉션은 이 목록을 확인할 카드를 찾는 데만 쓴다 — 확인하지 않을 때(동의 철회 등)는 받지 않는다.
  // 확인할 카드를 이미 알면 돌아왔을 때도 다시 받지 않는다: 떠나 있는 동안 끝난 카드가 새 목록에서 빠져, 끝난 것을 모르고 지나친다
  const refetchList = (query: { state: { data: ImportPages | undefined } }) =>
    isImport || toPollingIds(query.state.data).length === 0;
  const { data: allItems } = useInfiniteQuery({
    ...importQueries.items('ALL'),
    enabled: isImport || canCheck,
    refetchOnMount: refetchList,
    refetchOnWindowFocus: refetchList,
    refetchOnReconnect: refetchList,
  });
  const pollingIds = canCheck ? toPollingIds(allItems) : [];

  // 뮤테이션 캐시가 만든 순서라 마지막이 가장 최근이다. 가져오기만 저장 직후 10초 동안 1초마다 확인한다.
  const lastSavedAt = useMutationState({
    filters: { mutationKey: importMutationKeys.save, status: 'success' },
    select: (mutation) => mutation.state.submittedAt,
  }).at(-1);
  useQuery(
    importQueries.status(
      pollingIds,
      isImport && lastSavedAt !== undefined ? lastSavedAt : null,
    ),
  );
  useApplyImportStatus((itemIds) => {
    if (props.source === 'import') props.onCompleted(itemIds);
  });
  return null;
}
