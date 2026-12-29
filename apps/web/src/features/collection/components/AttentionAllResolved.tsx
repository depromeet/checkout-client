'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useNotifyAllResolved } from '@/features/collection/components/CollectionReturnToast';
import { goBackOrReplace } from '@/lib/history';
import { ROUTES } from '@/lib/routes';

/** 확인이 필요한 정보가 하나도 남지 않았다 — 컬렉션으로 옮기고 거기서 "모두 확인했어요."를 띄운다 (PRD 4-1) */
export function AttentionAllResolved() {
  const router = useRouter();
  const notifyAllResolved = useNotifyAllResolved();

  // ⚠️ C-18 예외: 마지막 정보는 상세에서 해결하거나 정리가 끝나서 빠지기도 해 옮길 핸들러 · 콜백이 없다.
  // 한 박자 미루고 정리 함수에서 취소해, StrictMode 이중 실행이나 다시 들어와 새로 받는 동안에는 떠나지 않는다(`CollectionMissingItem` 과 같다)
  useEffect(() => {
    const task = window.setTimeout(() => {
      goBackOrReplace(router, ROUTES.collection);
      notifyAllResolved();
    }, 0);
    return () => window.clearTimeout(task);
  }, [notifyAllResolved, router]);

  return <div aria-busy="true" className="flex-1" />;
}
