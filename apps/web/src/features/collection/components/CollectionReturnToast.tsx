'use client';

/**
 * 저장물 상세를 떠나 돌아간 화면(현황 · 목록 · 가져오기)에 띄우는 토스트. 화면이 바뀌어도 남도록 루트 레이아웃이 화면을 감싸 둔다.
 * - 삭제(S-10) 결과: 끝나면 "정보를 삭제했어요." (PRD COMMON-02), 실패하면 "삭제에 실패했어요." (디자인 답변). 문장형 안내라 마침표를 붙인다(디자인 답변).
 *   뮤테이션 캐시를 구독해 결과를 받는다 — 상세가 사라져도 결과는 여기서 받는다 (C-18 캐시 구독).
 *   이미 없는 저장물(404)은 실패로 알리지 않는다 — 상세가 없는 저장물로 정리하고 돌아가며 아래 안내를 띄운다(`CollectionItemDetail`).
 * - 없는 · 지운 · 다른 회원의 저장물(404)에서 돌아가면 "정보를 찾을 수 없어요." (#273 사용자 결정 — 아이콘 없는 글자 토스트).
 *   조회 실패는 뮤테이션이 아니라서 돌아가는 쪽(`CollectionMissingItem`)이 `useNotifyMissingItem` 으로 알린다.
 *   주소를 쳐서 들어온 상세에서 뒤로 가면 앞 화면이 다른 문서라 이 토스트도 함께 사라진다 — 떠나는 문서가 세션 저장소에 남기고
 *   돌아간 문서가 꺼내 띄운다(`pagehide` → `pageshow` · 처음 그릴 때).
 * - 확인이 필요한 정보를 모두 해결해 컬렉션으로 옮겨 가면 "모두 확인했어요." (PRD 4-1, 시안 5804:26900) — 옮기는 쪽(`AttentionAllResolved`)이 `useNotifyAllResolved` 로 알린다.
 * 화면 아래 자리 · 시간 · 모션은 시안 Toast 공통 규칙대로 `FloatingToast` 가 맡는다.
 * ⚠️ 임시 문구: "삭제에 실패했어요." 는 시안 · PRD 에 없어 디자인 파트와 정한 임시 문구다.
 * "정보를 찾을 수 없어요." 도 시안 · PRD 에 없어 스펙 UX 라이팅 가이드(WR-01 · 용어집 "정보" · 해요체)로 정한 문구다 — 디자인 확인 전
 */
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  matchMutation,
  type MutationCacheNotifyEvent,
  useQueryClient,
} from '@tanstack/react-query';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { COLLECTION_DELETE_MUTATION_KEY } from '@/features/collection/collection-queries';
import { ApiError } from '@/lib/api/api-error';

type ReturnResult = 'deleted' | 'failed' | 'missing' | 'resolved';

const TOAST: Record<ReturnResult, ReactNode> = {
  deleted: <Toast status="positive">정보를 삭제했어요.</Toast>,
  failed: <Toast status="negative">삭제에 실패했어요.</Toast>,
  missing: <Toast variant="text">정보를 찾을 수 없어요.</Toast>,
  resolved: <Toast status="positive">모두 확인했어요.</Toast>,
};

interface ShownToast {
  result: ReturnResult;
  /** 같은 결과가 이어져도 새로 띄우도록 띄운 차례를 쥔다 */
  turn: number;
}

/** 다른 문서로 돌아갈 때 "찾을 수 없어요" 를 넘기는 세션 저장소 칸 */
const MISSING_NOTICE_KEY = 'checkout.missingItemNotice';

// 사생활 보호 모드 · 저장소 차단에서는 읽기 · 쓰기가 예외를 던진다 — 그때는 다른 문서로 넘기지 못하고 같은 문서 안에서만 띄운다
function carryMissingNotice() {
  try {
    window.sessionStorage.setItem(MISSING_NOTICE_KEY, '1');
  } catch {
    // 넘길 곳이 없으면 돌아간 문서에서는 띄우지 못한다
  }
}

/** 앞 문서가 넘긴 알림을 꺼낸다 — 한 번 꺼내면 지워 다시 띄우지 않는다 */
function takeMissingNotice() {
  try {
    const carried = window.sessionStorage.getItem(MISSING_NOTICE_KEY) !== null;
    window.sessionStorage.removeItem(MISSING_NOTICE_KEY);
    return carried;
  } catch {
    return false;
  }
}

const NotifyMissingItemContext = createContext<(() => void) | null>(null);

/** 없는 저장물에서 돌아갈 때 돌아간 화면에 알린다. `CollectionReturnToast` 밖에서 부르면 알릴 곳이 없어 던진다 */
export function useNotifyMissingItem() {
  const notify = use(NotifyMissingItemContext);
  if (notify === null)
    throw new Error(
      'useNotifyMissingItem 은 CollectionReturnToast 안에서만 쓴다',
    );
  return notify;
}

const NotifyAllResolvedContext = createContext<(() => void) | null>(null);

/** 확인이 필요한 정보를 모두 해결해 떠날 때 돌아간 화면에 알린다. `CollectionReturnToast` 밖에서 부르면 알릴 곳이 없어 던진다 */
export function useNotifyAllResolved() {
  const notify = use(NotifyAllResolvedContext);
  if (notify === null)
    throw new Error(
      'useNotifyAllResolved 는 CollectionReturnToast 안에서만 쓴다',
    );
  return notify;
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
>): ReturnResult | null {
  if (action.type === 'success') return 'deleted';
  if (action.type === 'error' && !isMissingItem(action.error)) return 'failed';
  return null;
}

interface CollectionReturnToastProps {
  /** 토스트가 떠 있는 동안에도 옮겨 다닐 화면 */
  children: ReactNode;
}

export function CollectionReturnToast({
  children,
}: CollectionReturnToastProps) {
  const client = useQueryClient();
  const [shown, setShown] = useState<ShownToast | null>(null);

  // 메모: 받는 쪽(`CollectionMissingItem`)이 돌아가기 효과의 의존성에 둔다 — 토스트를 띄워 여기가 다시 그려질 때
  // 새 함수가 되면 그 효과가 다시 돌아 한 번 더 뒤로 간다
  const show = useCallback((result: ReturnResult) => {
    setShown((current) => ({
      result,
      turn: current === null ? 1 : current.turn + 1,
    }));
  }, []);
  // 알린 뒤 토스트가 다 보이기 전에 문서를 떠나면 돌아간 문서로 넘긴다
  const missingPending = useRef(false);
  const notifyMissingItem = useCallback(() => {
    missingPending.current = true;
    show('missing');
  }, [show]);

  // 메모: 떠나는 효과의 의존성에 든다 — 위와 같은 까닭으로 함수를 고정한다
  const notifyAllResolved = useCallback(() => show('resolved'), [show]);

  const handleDone = () => {
    missingPending.current = false;
    setShown(null);
  };

  // 다른 문서에서 돌아왔을 때 — 새로 불러오면 처음 그릴 때, 뒤로 가기 캐시에서 되살아나면 `pageshow` 에서 꺼낸다
  useEffect(() => {
    const handleShow = () => {
      if (takeMissingNotice()) show('missing');
    };
    const handleHide = () => {
      if (missingPending.current) carryMissingNotice();
    };
    handleShow();
    window.addEventListener('pageshow', handleShow);
    window.addEventListener('pagehide', handleHide);
    return () => {
      window.removeEventListener('pageshow', handleShow);
      window.removeEventListener('pagehide', handleHide);
    };
  }, [show]);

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
        if (result !== null) show(result);
      }),
    [client, show],
  );

  return (
    <NotifyMissingItemContext value={notifyMissingItem}>
      <NotifyAllResolvedContext value={notifyAllResolved}>
        {children}
      </NotifyAllResolvedContext>
      {shown !== null && (
        <FloatingToast key={shown.turn} onDone={handleDone}>
          {TOAST[shown.result]}
        </FloatingToast>
      )}
    </NotifyMissingItemContext>
  );
}
