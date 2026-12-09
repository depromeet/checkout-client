'use client';

/**
 * 가져오기 탭 화면 — 시안 `03 · 가져오기` 의 `IMPORT-04 정리 현황` · `IMPORT-01 저장` · `IMPORT-03 저장 성공 · 정리 완료`.
 * 위에서부터 제목 "정리 현황", 전체 · 미분류 탭, 회색 바탕의 정리 상태 목록, 하단 탭 위에 붙은 링크 담기 영역.
 * 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 5초마다 확인하고, 끝난 카드가 있으면 정리 완료 토스트를 띄운다(PRD IMPORT-03, 스펙 6절).
 * 카드 하나하나의 상태 변화는 화면 낭독기에 따로 알리지 않는다 — 5초마다 바뀌어 시끄럽다. 끝난 것은 정리 완료 토스트(`role="status"`)가 알린다(C-43).
 * 탭 이름 옆 개수("전체 7")는 I-2 의 `counts` 로 그리고, 5초 확인(I-5)을 받을 때마다 그 값으로 바꾼다(스펙 6절 정리 상태 목록 3번).
 * 토스트는 저장 실패 3초 · 정리 완료 8초 떠 있고, 마우스를 올려 두거나 키보드 초점이 안에 있는 동안은 사라지지 않는다 — [컬렉션에서 보기]를 누를 틈을 준다.
 * ⚠️ 임시: 동의 철회 안내 줄 · [다시 동의하기]는 #75 에서 잇는다
 */
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

import { useInfiniteQuery } from '@tanstack/react-query';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { Tab } from '@/components/tab/Tab';
import { TabItem } from '@/components/tab/TabItem';
import { Toast } from '@/components/toast/Toast';
import {
  type ImportFilter,
  importFilterSchema,
} from '@/features/import/api/get-import-items.schema';
import { ImportList } from '@/features/import/components/ImportList';
import { ImportListLoading } from '@/features/import/components/ImportListLoading';
import { ImportLoadError } from '@/features/import/components/ImportLoadError';
import { ImportStatusWatcher } from '@/features/import/components/ImportStatusWatcher';
import { SavePanel } from '@/features/import/components/SavePanel';
import { importQueries } from '@/features/import/import-queries';
import { countsOf } from '@/features/import/utils';
import { ROUTES } from '@/lib/routes';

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

/** 토스트가 떠 있는 시간 — 정리 완료는 [컬렉션에서 보기]를 누를 수 있게 더 길게 둔다 */
const TOAST_DURATION_MS: Record<ImportToast, number> = {
  saveFailed: 3_000,
  completed: 8_000,
};

export function ImportScreen() {
  const [filter, setFilter] = useState<ImportFilter>('ALL');
  const [toast, setToast] = useState<ImportToast | null>(null);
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

  const handleFilterChange = (value: string) => {
    setFilter(importFilterSchema.parse(value));
  };

  return (
    <div className="flex flex-1 flex-col">
      {/* 5초 상태 확인 — 그리는 것이 없어 로딩 자리도 비운다. 경계 안이라 브라우저에서만 돈다 */}
      <QueryBoundary fallback={null}>
        <ImportStatusWatcher onCompleted={() => setToast('completed')} />
      </QueryBoundary>
      {/* 제목과 탭은 목록을 내려도 위에 남긴다. 목록 카드(`relative`)가 뒤에 그려져 덮지 않게 위로 올린다 */}
      <div className="sticky top-0 z-10 bg-white">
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
      <div className="flex-1 bg-gray-0 px-20 py-16">
        {/* 탭을 바꾸면 경계도 새로 — 한 탭의 실패가 다른 탭에 남지 않게 */}
        <QueryBoundary
          key={filter}
          fallback={<ImportListLoading />}
          renderError={({ retry }) => <ImportLoadError onRetry={retry} />}
        >
          <ImportList filter={filter} />
        </QueryBoundary>
      </div>
      {/* 하단 탭 바로 위에 붙인다 — 하단 탭 높이(줄 53 + 위 선 1 + 아래 안전 영역, `BottomNavigation`)만큼 띄운다.
          ⚠️ C-56 예외: 하단 탭 높이 토큰(`bottom-nav/height` 56)이 실제 그림과 달라 같은 값을 그대로 쓴다 — 하단 탭 높이를 바꾸면 여기도 바꾼다 */}
      <div className="sticky bottom-[calc(54px+env(safe-area-inset-bottom))]">
        {toast !== null && (
          <div
            ref={holdToast}
            className="absolute inset-x-20 bottom-full mb-24"
          >
            {toast === 'saveFailed' ? (
              <Toast status="negative">
                링크를 저장하지 못했어요. 다시 시도해주세요.
              </Toast>
            ) : (
              <Toast status="positive">
                <span className="flex items-center justify-between gap-8">
                  정리가 완료됐어요.
                  {/* 이동이라 Snackbar 의 액션 버튼 대신 링크로 둔다(C-42) */}
                  <Link
                    href={ROUTES.collection}
                    className="shrink-0 typo-label-1-normal-bold text-gray-300 focus-visible:outline-2 focus-visible:outline-white"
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
        />
      </div>
    </div>
  );
}
