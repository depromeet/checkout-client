'use client';

import { useEffect, useState } from 'react';

import { matchMutation, useQueryClient } from '@tanstack/react-query';

import { Toast } from '@/components/toast/Toast';
import {
  COLLECTION_BOOKMARK_MUTATION_KEY,
  bookmarkMutationKey,
} from '@/features/collection/collection-queries';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

const TOAST_DURATION_MS = 3000;

interface BookmarkFailure {
  message: string;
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

      setFailure({
        message:
          event.mutation.state.variables === true
            ? '북마크하지 못했어요.'
            : '북마크를 해제하지 못했어요.',
      });
    });
  }, [client, itemId]);

  useEffect(() => {
    if (failure === null) return;
    const timeout = window.setTimeout(
      () => setFailure(null),
      TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [failure]);

  return failure === null ? null : (
    // ⚠️ C-56 예외: 북마크 변경 실패 토스트의 하단 여백(51px).
    <div className="pointer-events-none fixed inset-x-0 bottom-[51px] z-10 mx-auto max-w-md px-20">
      <Toast variant="text">{failure.message}</Toast>
    </div>
  );
}
