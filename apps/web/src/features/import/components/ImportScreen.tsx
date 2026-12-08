'use client';

/**
 * 가져오기 탭 화면 — 시안 `03 · 가져오기` 의 `IMPORT-04 정리 현황` · `IMPORT-01 저장` · `IMPORT-03 저장 성공 · 정리 완료`.
 * 위에서부터 제목 "정리 현황", 전체 · 미분류 탭, 회색 바탕의 정리 상태 목록, 하단 탭 위에 붙은 링크 담기 영역.
 * 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 5초마다 확인하고, 끝난 카드가 있으면 정리 완료 토스트를 띄운다(PRD IMPORT-03, 스펙 6절).
 * 카드 하나하나의 상태 변화는 화면 낭독기에 따로 알리지 않는다 — 5초마다 바뀌어 시끄럽다. 끝난 것은 정리 완료 토스트(`role="status"`)가 알린다(C-43).
 * ⚠️ 임시:
 * - 시안 탭 이름의 개수("전체 7")는 I-2 응답에 없어 이름만 보인다 — 서버에 개수를 받을지 물어야 한다(#76)
 * - 토스트가 떠 있는 시간은 시안 · PRD 에 없어 임시 값이다
 * - 동의 철회 안내 줄 · [다시 동의하기]는 #75 에서 잇는다
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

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
import { SavePanel } from '@/features/import/components/SavePanel';
import {
  importQueries,
  useApplyImportStatus,
} from '@/features/import/import-queries';
import { pollingItemIds } from '@/features/import/utils';
import { ROUTES } from '@/lib/routes';

/** ⚠️ 임시: 토스트가 떠 있는 시간 — 시안 · PRD 에 없다 */
const TOAST_DURATION_MS = 3_000;

const TAB_LABEL: Record<ImportFilter, string> = {
  ALL: '전체',
  UNCLASSIFIED: '미분류',
};

type ImportToast = 'saveFailed' | 'completed';

export function ImportScreen() {
  const [filter, setFilter] = useState<ImportFilter>('ALL');
  const [toast, setToast] = useState<ImportToast | null>(null);

  // 5초 확인은 전체 목록의 정리 전 · 정리 중 카드로 한다 — 미분류 탭을 보고 있어도 이어진다.
  // 목록을 그리는 쪽(`ImportList`)과 같은 캐시를 읽기만 한다. 받기 전 · 실패면 확인할 카드가 없다(C-17 예외 — 폴링 입력)
  const allItems = useInfiniteQuery(importQueries.items('ALL'));
  const pollingIds =
    allItems.data === undefined
      ? []
      : pollingItemIds(allItems.data.pages.flatMap((page) => page.items));
  useQuery(importQueries.status(pollingIds));
  useApplyImportStatus(() => setToast('completed'));

  // 토스트 닫기는 타이머라 효과에서 한다(C-18)
  useEffect(() => {
    if (toast === null) return;
    const id = setTimeout(() => setToast(null), TOAST_DURATION_MS);
    return () => clearTimeout(id);
  }, [toast]);

  const handleFilterChange = (value: string) => {
    setFilter(importFilterSchema.parse(value));
  };

  return (
    <div className="flex flex-1 flex-col">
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
              {TAB_LABEL[option]}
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
      {/* 하단 탭 바로 위에 붙인다 — 하단 탭 높이(줄 51 + 위 선 1 + 아래 안전 영역, `BottomNavigation`)만큼 띄운다.
          ⚠️ C-56 예외: 하단 탭 높이 토큰(`bottom-nav/height` 56)이 실제 그림과 달라 같은 값을 그대로 쓴다 — 하단 탭 높이를 바꾸면 여기도 바꾼다 */}
      <div className="sticky bottom-[calc(52px+env(safe-area-inset-bottom))]">
        {toast === 'saveFailed' && (
          <Toast
            status="negative"
            className="absolute inset-x-20 bottom-full mb-24"
          >
            링크를 저장하지 못했어요. 다시 시도해주세요.
          </Toast>
        )}
        {toast === 'completed' && (
          <Toast
            status="positive"
            className="absolute inset-x-20 bottom-full mb-24"
          >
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
        <SavePanel
          onSaved={() => setFilter('ALL')}
          onSaveFailed={() => setToast('saveFailed')}
        />
      </div>
    </div>
  );
}
