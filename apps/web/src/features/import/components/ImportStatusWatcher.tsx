'use client';

import {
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

interface ImportTabProps {
  source: 'import';
  onCompleted: (itemIds: number[]) => void;
}

interface CollectionProps {
  source: 'collection';
}

/**
 * I-5 정리 상태 확인. 가져오기에서는 미분류를 보는 동안에도 전체 목록을 받고, 저장 직후에는 빠르게 확인한다.
 * 컬렉션에서는 전체 목록을 따로 요청하지 않고 이미 받아 둔 카드만 5초마다 확인한다.
 * 목록이나 내 정보가 없으면 확인하지 않는다(C-17). 내 정보는 MemberGate 가 받는다.
 * 처음 확인할 시각을 브라우저에서 읽도록 QueryBoundary 안에 둔다.
 */
export function ImportStatusWatcher(props: ImportTabProps | CollectionProps) {
  const isImport = props.source === 'import';
  const { data: allItems } = useInfiniteQuery({
    ...importQueries.items('ALL'),
    enabled: isImport,
  });
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const pollingIds =
    allItems === undefined ||
    me === undefined ||
    me.termsAgreementRequired ||
    isAiConsentWithdrawn(me)
      ? []
      : pollingItemIds(allItems.pages.flatMap((page) => page.items));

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
