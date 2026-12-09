'use client';

/**
 * 저장물 삭제(S-10) 결과 토스트 — 끝나면 "정보를 삭제했어요." (PRD COMMON-02), 실패하면 "삭제에 실패했어요." (디자인 답변). 문장형 안내라 마침표를 붙인다(디자인 답변).
 * 지운 뒤 상세에서 앞 화면(현황 · 목록 · 가져오기)으로 옮겨 가므로, 화면이 바뀌어도 남는 루트 레이아웃에 둔다.
 * 뮤테이션 캐시를 구독해 결과를 받는다 — 상세가 사라져도 결과는 여기서 받는다 (C-18 캐시 구독).
 * 이미 없는 저장물(404)은 실패로 알리지 않는다 — 상세가 없는 저장물로 정리하고 돌아간다(`CollectionItemDetail`).
 * 시안 Toast 공통 규칙(2981:22855): 하단 기준선(화면 아래에 고정된 요소 중 가장 위 요소의 윗변)에서 16 위,
 * 고정 요소가 없으면 안전 영역 위 16. 1.5초 보이고, 등장 220ms ease-out(아래 12 → 0 · 투명 → 불투명) · 퇴장 160ms ease-in(→ 투명).
 * 고정 요소는 `data-bottom-bar` 를 단다 — 하단 탭, 상세 [원문 보기] 칸.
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
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/cn';

const TOAST_DURATION_MS = 1500;
const TOAST_EXIT_MS = 160;
const TOAST_GAP_PX = 16;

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
  /** 퇴장 모션 중 */
  leaving: boolean;
}

/** 화면 아래 고정 요소 중 가장 위 요소의 윗변이 화면 아래에서 떨어진 거리. 없으면 null */
function bottomBarHeight() {
  const tops = [...document.querySelectorAll('[data-bottom-bar]')].map(
    (bar) => bar.getBoundingClientRect().top,
  );
  return tops.length === 0 ? null : window.innerHeight - Math.min(...tops);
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
  const [barHeight, setBarHeight] = useState<number | null>(null);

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
          leaving: false,
        }));
      }),
    [client],
  );

  // 보이는 1.5초가 지나면 퇴장 모션, 모션이 끝나면 닫는다
  useEffect(() => {
    if (shown === null) return;
    const timeout = window.setTimeout(
      () => setShown(shown.leaving ? null : { ...shown, leaving: true }),
      shown.leaving ? TOAST_EXIT_MS : TOAST_DURATION_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [shown]);

  // 떠 있는 동안 하단 기준선을 잰다 — 삭제 뒤 화면을 옮기면 고정 요소가 바뀌어 DOM 변화 · 창 크기 변화마다 다시 잰다
  const isShown = shown !== null;
  useEffect(() => {
    if (!isShown) return;
    const measure = () => setBarHeight(bottomBarHeight());
    const frame = window.requestAnimationFrame(measure);
    const observer = new MutationObserver(measure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('resize', measure);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [isShown]);

  if (shown === null) return null;
  const { status, message } = TOAST[shown.result];
  return (
    <div
      key={shown.turn}
      className={cn(
        'pointer-events-none fixed inset-x-0 z-10 mx-auto max-w-md px-20 transition-[translate,opacity] duration-220 ease-out starting:translate-y-12 starting:opacity-0',
        shown.leaving && 'opacity-0 duration-160 ease-in',
      )}
      // 하단 기준선은 화면마다 달라 그때 잰 값으로 둔다(토큰 값이 아니다)
      style={{
        bottom:
          barHeight === null
            ? `calc(${TOAST_GAP_PX}px + env(safe-area-inset-bottom))`
            : barHeight + TOAST_GAP_PX,
      }}
    >
      <Toast status={status}>{message}</Toast>
    </div>
  );
}
