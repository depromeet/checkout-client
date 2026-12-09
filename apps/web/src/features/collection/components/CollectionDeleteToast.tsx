'use client';

/**
 * 저장물 삭제(S-10)가 끝나면 "정보를 삭제했어요." (PRD COMMON-02).
 * 지운 뒤 상세에서 앞 화면(현황 · 목록 · 가져오기)으로 옮겨 가므로, 화면이 바뀌어도 남는 루트 레이아웃에 둔다.
 * 뮤테이션 캐시를 구독해 성공을 받는다 — 상세가 사라져도 성공 알림은 여기서 받는다 (C-18 캐시 구독).
 * ⚠️ 임시: 토스트 모양 · 자리는 시안을 받지 못해 가져오기 "정리가 완료됐어요."(Positive, 하단 탭 위 24)를 따른다
 */
import { useEffect, useState } from 'react';

import { matchMutation, useQueryClient } from '@tanstack/react-query';

import { Toast } from '@/components/toast/Toast';
import { COLLECTION_DELETE_MUTATION_KEY } from '@/features/collection/collection-queries';

const TOAST_DURATION_MS = 3000;

export function CollectionDeleteToast() {
  const client = useQueryClient();
  // 같은 문구가 이어져도 새로 띄우도록 띄운 횟수로 쥔다 — 0 이면 닫힘
  const [shownCount, setShownCount] = useState(0);

  useEffect(
    () =>
      client.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        if (
          !matchMutation(
            { mutationKey: COLLECTION_DELETE_MUTATION_KEY },
            event.mutation,
          )
        )
          return;
        setShownCount((count) => count + 1);
      }),
    [client],
  );

  useEffect(() => {
    if (shownCount === 0) return;
    const timeout = window.setTimeout(
      () => setShownCount(0),
      TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [shownCount]);

  return shownCount === 0 ? null : (
    // ⚠️ C-56 예외: 하단 탭 높이(줄 51 + 위 선 1 + 안전 영역) — 가져오기 토스트와 같은 값. 하단 탭 높이를 바꾸면 여기도 바꾼다
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(52px+env(safe-area-inset-bottom))] z-10 mx-auto max-w-md px-20 pb-24">
      <Toast status="positive">정보를 삭제했어요.</Toast>
    </div>
  );
}
