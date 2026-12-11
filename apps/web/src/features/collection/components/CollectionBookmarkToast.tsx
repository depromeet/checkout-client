'use client';

/**
 * 북마크 변경 실패 토스트 — 상세(그 저장물만)와 목록(컬렉션 전체)이 쓴다.
 * 같은 저장물의 마지막 요청이 실패했을 때만 알린다 — 북마크 상태는 그 요청이 끝날 때 정리된다.
 * 자리 · 시간 · 모션은 시안 Toast 공통 규칙(2981:22855)대로 `CollectionFloatingToast` 가 맡는다.
 * #161 에서 공용 자리를 만들 때 이 토스트만 옮기지 않아 상세 [원문 보기]를 가렸던 것을 맞췄다(#265)
 */
import { useEffect, useState } from 'react';

import { matchMutation, useQueryClient } from '@tanstack/react-query';

import { Toast } from '@/components/toast/Toast';
import {
  COLLECTION_BOOKMARK_MUTATION_KEY,
  bookmarkMutationKey,
} from '@/features/collection/collection-queries';
import { CollectionFloatingToast } from '@/features/collection/components/CollectionFloatingToast';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface BookmarkFailure {
  message: string;
  /** 새 실패가 이어져도 처음부터 다시 세도록 띄운 차례를 쥔다 */
  turn: number;
}

interface CollectionBookmarkToastProps {
  /** 이 저장물의 실패만 알린다. `null` 이면 컬렉션의 모든 저장물 */
  itemId: number | null;
}

export function CollectionBookmarkToast({
  itemId,
}: CollectionBookmarkToastProps) {
  const client = useQueryClient();
  const [failure, setFailure] = useState<BookmarkFailure | null>(null);
  // 다른 화면에 갔다 돌아오면 떠 있던 실패 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setFailure(null));

  useEffect(() => {
    const cache = client.getMutationCache();
    const watchedKey =
      itemId === null
        ? COLLECTION_BOOKMARK_MUTATION_KEY
        : bookmarkMutationKey(itemId);
    return cache.subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'error') return;
      if (!matchMutation({ mutationKey: watchedKey }, event.mutation)) return;
      const { mutationKey } = event.mutation.options;
      if (mutationKey === undefined) return;

      // 북마크 상태는 같은 저장물의 마지막 요청이 끝날 때 정리된다.
      const pending = cache.find({
        mutationKey,
        exact: true,
        status: 'pending',
      });
      if (pending !== undefined) return;

      const message =
        event.mutation.state.variables === true
          ? '북마크하지 못했어요.'
          : '북마크를 해제하지 못했어요.';
      setFailure((current) => ({
        message,
        turn: current === null ? 1 : current.turn + 1,
      }));
    });
  }, [client, itemId]);

  if (failure === null) return null;
  return (
    <CollectionFloatingToast key={failure.turn} onDone={() => setFailure(null)}>
      <Toast variant="text">{failure.message}</Toast>
    </CollectionFloatingToast>
  );
}
