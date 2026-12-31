'use client';

/**
 * 가져오기 탭 화면 — 시안 `03 · 가져오기` 의 `IMPORT-04 정리 현황` · `IMPORT-01 저장` · `IMPORT-03 저장 성공 · 정리 완료`.
 * 위에서부터 제목 "정리 현황", 전체 · 미분류 탭, 회색 바탕의 정리 상태 목록, 하단 탭 위에 붙은 링크 담기 영역.
 * 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 5초마다 확인하고, 끝난 카드가 있으면 정리 완료 토스트를 띄운다(PRD IMPORT-03, 스펙 6절).
 * 카드 하나하나의 상태 변화는 화면 낭독기에 따로 알리지 않는다 — 5초마다 바뀌어 시끄럽다. 끝난 것은 정리 완료 토스트(`role="status"`)가 알린다(C-43).
 * 탭 이름 옆 개수("전체 7")는 I-2 의 `counts` 로 그리고, 5초 확인(I-5)을 받을 때마다 그 값으로 바꾼다(스펙 6절 정리 상태 목록 3번).
 * 토스트 아이콘은 시안대로 바꿔 끼운다 — 저장 실패 `Icon/warning-circle`, 정리 완료 `Icon/check-circle`(3901:21792 · 2787:18052).
 * 정리 완료 토스트의 [컬렉션에서 보기]는 이번에 끝난 저장물의 상세로 간다(시안 2912:21735). 여럿이 함께 끝나면 첫 번째로.
 * 끝난 저장물은 상세(S-3)를 받아 본 뒤 알린다 — 정리에 실패해 기타로 들어간 것도 끝난 것으로 오기 때문이다(#489). 상세를 받지 못하면 알리지 않는다.
 * 토스트는 저장 실패 3초 · 정리 완료 8초 떠 있고, 마우스를 올려 두거나 키보드 초점이 안에 있는 동안은 사라지지 않는다 — [컬렉션에서 보기]를 누를 틈을 준다.
 * 외부 AI 전송 동의를 철회한 동안(PRD COMMON-03, 시안 `IMPORT-04 · 정리 목록 - 동의 철회`)은 목록 맨 위에 안내 줄과 [다시 동의하기]를 두고,
 * [링크 담기] · [다시 정리]는 숨기지 않은 채 누르면 API 를 부르지 않고 안내 창을 띄운다(스펙 6절 동의를 철회한 동안).
 * [다시 동의하기]는 이 화면에서 다시 동의 확인 창을 띄운다 — 동의하면 내 정보가 바뀌어 5초 확인이 다시 돌고 멈춘 정리가 이어진다.
 */
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { ABOVE_BOTTOM_NAV } from '@/components/bottom-navigation/utils';
import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { Tab } from '@/components/tab/Tab';
import { TabItem } from '@/components/tab/TabItem';
import { Toast } from '@/components/toast/Toast';
import { collectionQueries } from '@/features/collection/collection-queries';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import { ConsentWithdrawnNotice } from '@/features/consent/components/ConsentWithdrawnNotice';
import { ImportList } from '@/features/import/components/ImportList';
import { ImportListLoading } from '@/features/import/components/ImportListLoading';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { ImportStatusWatcher } from '@/features/import/components/ImportStatusWatcher';
import { SavePanel } from '@/features/import/components/SavePanel';
import { importQueries } from '@/features/import/import-queries';
import { announcesCompletion, countsOf } from '@/features/import/utils';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import {
  type ImportFilter,
  importFilterSchema,
} from '@/lib/api/get-import-items.schema';
import { cn } from '@/lib/cn';
import { collectionItemRoute } from '@/lib/routes';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

const TAB_LABEL: Record<ImportFilter, string> = {
  ALL: '전체',
  UNCLASSIFIED: '미분류',
};

/** 탭 개수 — `counts` 에서 탭마다 읽을 칸 */
const TAB_COUNT_KEY = {
  ALL: 'all',
  UNCLASSIFIED: 'unclassified',
} as const satisfies Record<ImportFilter, string>;

type ImportToast = 'saveFailed' | 'completed';

/** 동의 철회 동안 띄우는 창 — 막은 버튼을 누르면 안내 창, [다시 동의하기]를 누르면 다시 동의 확인 창 */
type ConsentDialog = 'required' | 'reagree';

/** 동의를 철회한 동안 목록 맨 위 안내 (PRD COMMON-03 · 시안 2912:18565) */
const CONSENT_WITHDRAWN_NOTICE =
  '동의를 철회해서 정리가 멈춰 있어요. 다시 동의하면 이어서 정리돼요.';

/** 토스트가 떠 있는 시간 — 정리 완료는 [컬렉션에서 보기]를 누를 수 있게 더 길게 둔다 */
const TOAST_DURATION_MS: Record<ImportToast, number> = {
  saveFailed: 3_000,
  completed: 8_000,
};

export function ImportScreen() {
  const [filter, setFilter] = useState<ImportFilter>('ALL');
  const [toast, setToast] = useState<ImportToast | null>(null);
  // 정리 완료 토스트가 가리키는 저장물 — [컬렉션에서 보기]가 그 상세로 간다
  const [completedItemId, setCompletedItemId] = useState<number | null>(null);
  const queryClient = useQueryClient();
  // 화면이 숨겨진 횟수 — 상세를 받는 사이 다른 탭에 갔으면 늦게 온 결과로 토스트를 띄우지 않는다
  const hideCountRef = useRef(0);
  // 다른 탭에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => {
    hideCountRef.current += 1;
    setToast(null);
  });
  const [consentDialog, setConsentDialog] = useState<ConsentDialog | null>(
    null,
  );
  // 내 정보는 화면 입구(MemberGate)가 받아 두고, 받기 전에는 안쪽을 가린다. 여기는 틀(경계 밖)이라 기다리지 않고 캐시를 읽기만 한다 —
  // 서버에서 미리 그릴 때 기다리거나 조회하지 않게(C-17 예외). 받기 전이면 철회가 아닌 것으로 그린다
  const { data: me } = useQuery(memberQueries.me());
  const isConsentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);
  const [isToastHovered, setIsToastHovered] = useState(false);
  const [isToastFocused, setIsToastFocused] = useState(false);
  const isToastHeld = isToastHovered || isToastFocused;
  // 탭 개수는 틀(경계 밖)이라 목록 캐시를 읽기만 한다 — 받기 전 · 실패면 이름만 보인다(C-17 예외).
  // 전체 목록은 5초 확인(`ImportStatusWatcher`)이 늘 붙잡고 있어 어느 탭을 보든 남아 있다
  const counts = useInfiniteQuery({
    ...importQueries.items('ALL'),
    select: ({ pages }) => countsOf(pages),
  }).data;

  // 토스트 닫기는 타이머라 효과에서 한다(C-18). 붙잡고 있는 동안은 멈추고, 놓으면 처음부터 다시 센다
  useEffect(() => {
    if (toast === null || isToastHeld) return;
    const id = setTimeout(() => setToast(null), TOAST_DURATION_MS[toast]);
    return () => clearTimeout(id);
  }, [toast, isToastHeld]);

  // 마우스 · 초점이 토스트에 머무는 동안 붙잡는다 — 누르는 곳이 아니라 머무는 곳이라 요소에 핸들러를 달지 않고 브라우저 이벤트를 구독한다(C-18).
  // 함수가 같아야 그릴 때마다 구독을 다시 걸지 않는다 — 다시 걸면 정리에서 붙잡음을 풀어 다시 그리기가 이어진다(C-20)
  const holdToast = useCallback((node: HTMLDivElement) => {
    // 마우스만 본다 — 손가락으로 누른 것은 머무는 것이 아니라, 휴대폰에서는 시간이 지나면 사라진다
    const handlePointerEnter = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setIsToastHovered(true);
    };
    const handlePointerLeave = () => setIsToastHovered(false);
    const handleFocusIn = () => setIsToastFocused(true);
    // 초점이 토스트 안에서 옮겨 다니는 동안은 붙잡은 채로 둔다
    const handleFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node && node.contains(next)))
        setIsToastFocused(false);
    };
    node.addEventListener('pointerenter', handlePointerEnter);
    node.addEventListener('pointerleave', handlePointerLeave);
    node.addEventListener('focusin', handleFocusIn);
    node.addEventListener('focusout', handleFocusOut);
    return () => {
      node.removeEventListener('pointerenter', handlePointerEnter);
      node.removeEventListener('pointerleave', handlePointerLeave);
      node.removeEventListener('focusin', handleFocusIn);
      node.removeEventListener('focusout', handleFocusOut);
      // 토스트가 사라지면 다음 토스트가 붙잡힌 채로 시작하지 않게 푼다
      setIsToastHovered(false);
      setIsToastFocused(false);
    };
  }, []);

  const handleCompleted = async (itemIds: readonly number[]) => {
    const hideCount = hideCountRef.current;
    // 캐시에 남은 정리 전 상세로 판단하지 않게 늘 새로 받는다
    const results = await Promise.allSettled(
      itemIds.map((itemId) =>
        queryClient.fetchQuery({
          ...collectionQueries.detail(itemId),
          staleTime: 0,
        }),
      ),
    );
    if (hideCountRef.current !== hideCount) return;
    const announced = results.find(
      (result) =>
        result.status === 'fulfilled' && announcesCompletion(result.value),
    );
    if (announced === undefined || announced.status === 'rejected') return;
    setCompletedItemId(announced.value.itemId);
    setToast('completed');
  };

  const handleFilterChange = (value: string) => {
    setFilter(importFilterSchema.parse(value));
  };

  const handleConsentDialogChange = (open: boolean) => {
    if (!open) setConsentDialog(null);
  };

  return (
    // 키보드가 열린 동안 뒤 목록을 멈춘다(globals.css) — 보이는 칸이 좁아 목록이 끌려도 볼 것이 없고, 링크를 쓰는 중이다
    <div data-keyboard-locks-scroll className="flex flex-1 flex-col">
      {/* 5초 상태 확인 — 그리는 것이 없어 로딩 자리도 비운다. 경계 안이라 브라우저에서만 돈다 */}
      <QueryBoundary fallback={null}>
        <ImportStatusWatcher
          source="import"
          onCompleted={(itemIds) => void handleCompleted(itemIds)}
        />
      </QueryBoundary>
      {/* 제목과 탭은 목록을 내려도 위에 남긴다. 목록 카드(`relative`)가 뒤에 그려져 덮지 않게 위로 올린다.
          키보드가 열린 동안은 붙이지 않는다 — 키보드 위 좁은 칸에서 아래 링크 담기 영역의 제목을 덮는다(#220) */}
      <div className="sticky top-0 z-10 bg-white in-data-keyboard-open:static">
        <h1 className="px-20 py-16 typo-title-3-bold text-gray-900">
          정리 현황
        </h1>
        <Tab
          aria-label="정리 상태 목록"
          value={filter}
          onValueChange={handleFilterChange}
        >
          {importFilterSchema.options.map((option) => (
            <TabItem key={option} value={option}>
              {counts === undefined || counts === null
                ? TAB_LABEL[option]
                : `${TAB_LABEL[option]} ${counts[TAB_COUNT_KEY[option]]}`}
            </TabItem>
          ))}
        </Tab>
      </div>
      <div className="flex flex-1 flex-col gap-12 bg-gray-0 px-20 py-16">
        {/* 안내 줄은 두 탭 모두 목록 맨 위에 둔다 — 목록을 받지 못해도 보인다 */}
        {isConsentWithdrawn && (
          <ConsentWithdrawnNotice onReagree={() => setConsentDialog('reagree')}>
            {CONSENT_WITHDRAWN_NOTICE}
          </ConsentWithdrawnNotice>
        )}
        {/* 탭을 바꾸면 경계도 새로 — 한 탭의 실패가 다른 탭에 남지 않게 */}
        <QueryBoundary
          key={filter}
          fallback={<ImportListLoading />}
          renderError={({ retry }) => <ImportLoadError onRetry={retry} />}
        >
          <ImportList
            filter={filter}
            onConsentRequired={() => setConsentDialog('required')}
          />
        </QueryBoundary>
      </div>
      {/* 하단 탭 바로 위에 붙인다 — 하단 탭 높이(`ABOVE_BOTTOM_NAV`)만큼 띄운다.
          키보드가 열린 동안은 하단 탭이 숨어 키보드 바로 위에 붙인다(#220).
          바탕은 목록과 같은 회색 — 이 칸은 목록 다음 줄에 제 자리를 차지해, 목록이 짧거나 맨 아래일 때 시트의 둥근 모서리 뒤로
          페이지 바탕(흰색)이 비친다. 시안(2787:18052)처럼 모서리 뒤가 목록 색으로 이어지게 한다(#283) */}
      <div
        className={cn(
          'sticky bg-gray-0 in-data-keyboard-open:bottom-0',
          ABOVE_BOTTOM_NAV.bottom,
        )}
      >
        {toast !== null && (
          <div
            ref={holdToast}
            className="absolute inset-x-20 bottom-full mb-16"
          >
            {toast === 'saveFailed' ? (
              <Toast status="negative">
                링크를 저장하지 못했어요. 다시 시도해주세요.
              </Toast>
            ) : completedItemId === null ? null : (
              <Toast status="positive">
                <span className="flex items-center justify-between gap-8">
                  정리가 완료됐어요.
                  {/* 이동이라 Snackbar 의 액션 버튼 대신 링크로 둔다(C-42) */}
                  <Link
                    href={collectionItemRoute(completedItemId, 'import')}
                    className="shrink-0 typo-label-1-normal-bold text-gray-600 focus-visible:outline-2 focus-visible:outline-gray-900"
                  >
                    컬렉션에서 보기
                  </Link>
                </span>
              </Toast>
            )}
          </div>
        )}
        <SavePanel
          onSaved={() => setFilter('ALL')}
          onSaveFailed={() => setToast('saveFailed')}
          onConsentRequired={() => setConsentDialog('required')}
          onViewImportList={() => setFilter('ALL')}
        />
      </div>
      <ConsentRequiredDialog
        open={consentDialog === 'required'}
        onOpenChange={handleConsentDialogChange}
        onReagree={() => setConsentDialog('reagree')}
      />
      <AiReagreeDialog
        open={consentDialog === 'reagree'}
        onOpenChange={handleConsentDialogChange}
      />
    </div>
  );
}
