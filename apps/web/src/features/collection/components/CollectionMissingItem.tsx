'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { useNotifyMissingItem } from '@/features/collection/components/CollectionReturnToast';
import type { DetailLeaveReason } from '@/features/collection/utils';
import { goBackOrReplace } from '@/lib/history';
import { removeCollectionItem } from '@/lib/query/collection-cache';

interface CollectionMissingItemProps {
  itemId: number;
  backHref: string;
  /** 없는 저장물이면 돌아간 화면에 "정보를 찾을 수 없어요." 를 띄운다. 동의 철회로 막힌 저장물은 알리지 않는다 */
  reason: DetailLeaveReason;
}

export function CollectionMissingItem({
  itemId,
  backHref,
  reason,
}: CollectionMissingItemProps) {
  const router = useRouter();
  const client = useQueryClient();
  const notifyMissingItem = useNotifyMissingItem();

  // ⚠️ C-18 예외: S-3 조회 404 는 누름도 뮤테이션도 아니라 옮길 핸들러 · 콜백이 없다.
  // 그려질 때 목록 · 현황 캐시에서 빼고 돌아간다. 돌아가기는 뒤로 가기일 수 있어 두 번 돌면 두 칸 물러나므로,
  // 한 박자 미루고 정리 함수에서 취소해 StrictMode 이중 실행에도 한 번만 떠난다(숨겼다 다시 보이면 다시 떠난다).
  // 시트 · 삭제 확인 창 · 저장하지 않은 메모가 쌓은 기록부터 걷는다 — 그대로 뒤로 가면 그 칸만 걷히고 빈 화면에 남는다.
  // 알림도 같은 박자에 보내 한 번만 띄운다 — 토스트는 화면이 바뀌어도 남는 루트 레이아웃(`CollectionReturnToast`)이 띄운다
  useEffect(() => {
    removeCollectionItem(client, itemId);
    const task = window.setTimeout(() => {
      leaveModalHistory(() => goBackOrReplace(router, backHref));
      if (reason === 'not-found') notifyMissingItem();
    }, 0);
    return () => window.clearTimeout(task);
  }, [backHref, client, itemId, notifyMissingItem, reason, router]);

  return <div aria-busy="true" />;
}
