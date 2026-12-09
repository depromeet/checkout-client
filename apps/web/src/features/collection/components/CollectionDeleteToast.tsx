'use client';

/**
 * 저장물 삭제(S-10) 결과 토스트 — 끝나면 "정보를 삭제했어요." (PRD COMMON-02), 실패하면 "삭제에 실패했어요." (디자인 답변). 문장형 안내라 마침표를 붙인다(디자인 답변).
 * 지운 뒤 상세에서 앞 화면(현황 · 목록 · 가져오기)으로 옮겨 가므로, 화면이 바뀌어도 남는 루트 레이아웃에 둔다.
 * 뮤테이션 캐시를 구독해 결과를 받는다 — 상세가 사라져도 결과는 여기서 받는다 (C-18 캐시 구독).
 * 이미 없는 저장물(404)은 실패로 알리지 않는다 — 상세가 없는 저장물로 정리하고 돌아간다(`CollectionItemDetail`).
 * 화면 아래 자리 · 시간 · 모션은 시안 Toast 공통 규칙대로 `CollectionFloatingToast` 가 맡는다.
 * ⚠️ 임시 문구: "삭제에 실패했어요." 는 시안 · PRD 에 없어 디자인 파트와 정한 임시 문구다
 */
import { useEffect, useState } from 'react';

import {
  matchMutation,
  type MutationCacheNotifyEvent,
  useQueryClient,
} from '@tanstack/react-query';

import { Toast } from '@/components/toast/Toast';
import { COLLECTION_DELETE_MUTATION_KEY } from '@/features/collection/collection-queries';
import { CollectionFloatingToast } from '@/features/collection/components/CollectionFloatingToast';
import { ApiError } from '@/lib/api/api-error';

type DeleteResult = 'deleted' | 'failed';

const TOAST: Record<
  DeleteResult,
  { status: 'positive' | 'negative'; message: string }
> = {
  deleted: { status: 'positive', message: '정보를 삭제했어요.' },
  failed: { status: 'negative', message: '삭제에 실패했어요.' },
};

interface ShownToast {
  result: DeleteResult;
  /** 같은 결과가 이어져도 새로 띄우도록 띄운 차례를 쥔다 */
  turn: number;
}

function isMissingItem(error: unknown) {
  return error instanceof ApiError && error.status === 404;
}

/** 끝난 삭제 요청의 알릴 결과. 진행 중이거나 404 면 null */
function deleteResultOf({
  action,
}: Extract<
  MutationCacheNotifyEvent,
  { type: 'updated' }
>): DeleteResult | null {
  if (action.type === 'success') return 'deleted';
  if (action.type === 'error' && !isMissingItem(action.error)) return 'failed';
  return null;
}

export function CollectionDeleteToast() {
  const client = useQueryClient();
  const [shown, setShown] = useState<ShownToast | null>(null);

  useEffect(
    () =>
      client.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated') return;
        if (
          !matchMutation(
            { mutationKey: COLLECTION_DELETE_MUTATION_KEY },
            event.mutation,
          )
        )
          return;
        const result = deleteResultOf(event);
        if (result === null) return;
        setShown((current) => ({
          result,
          turn: current === null ? 1 : current.turn + 1,
        }));
      }),
    [client],
  );

  if (shown === null) return null;
  const { status, message } = TOAST[shown.result];
  return (
    <CollectionFloatingToast key={shown.turn} onDone={() => setShown(null)}>
      <Toast status={status}>{message}</Toast>
    </CollectionFloatingToast>
  );
}
