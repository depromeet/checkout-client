'use client';

import { useEffect, useState } from 'react';

import { matchMutation, useQueryClient } from '@tanstack/react-query';

import { COLLECTION_BOOKMARK_MUTATION_KEY } from '@/features/collection/collection-queries';

const TOAST_DURATION_MS = 3000;

interface BookmarkFailure {
  message: string;
}

export function CollectionBookmarkToast() {
  const client = useQueryClient();
  const [failure, setFailure] = useState<BookmarkFailure | null>(null);

  useEffect(() => {
    const cache = client.getMutationCache();
    return cache.subscribe((event) => {
      if (event.type !== 'updated' || event.action.type !== 'error') return;
      if (
        !matchMutation(
          { mutationKey: COLLECTION_BOOKMARK_MUTATION_KEY },
          event.mutation,
        )
      )
        return;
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
  }, [client]);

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
      <p
        role="status"
        className="rounded-toast-radius bg-action px-16 py-12 typo-body-2-normal-medium text-on-action shadow-normal-medium"
      >
        {failure.message}
      </p>
    </div>
  );
}
