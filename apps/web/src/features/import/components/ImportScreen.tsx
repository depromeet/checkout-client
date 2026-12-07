'use client';

/**
 * 가져오기 탭 화면 — 시안 `03 · 가져오기` 의 `IMPORT-04 정리 현황` · `IMPORT-01 저장` · `IMPORT-03 저장 성공 · 정리 완료`.
 * 위에서부터 제목 "정리 현황", 전체 · 미분류 탭, 회색 바탕의 정리 상태 목록, 하단 탭 위에 붙은 링크 담기 영역.
 * 가져오기 탭을 보는 동안 정리 전 · 정리 중 카드를 5초마다 확인하고, 끝난 카드가 있으면 정리 완료 토스트를 띄운다(PRD IMPORT-03, 스펙 6절).
 * ⚠️ 임시:
 * - 시안 탭 이름의 개수("전체 7")는 I-2 응답에 없어 이름만 보인다 — 서버에 개수를 받을지 물어야 한다
 * - 목록 바탕 #F3F5F8 은 토큰에 없어 가장 가까운 gray-50 을 쓴다
 * - 토스트가 떠 있는 시간은 시안 · PRD 에 없어 임시 값이다
 * - 동의 철회 안내 줄 · [다시 동의하기]는 내 정보(A-5) 훅이 들어온 뒤 잇는다
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { Tab } from '@/components/tabs/Tab';
import { Tabs } from '@/components/tabs/Tabs';
import { Toast } from '@/components/toast/Toast';
import {
  type ImportFilter,
  importFilterSchema,
} from '@/features/import/api/get-import-items.schema';
import { ImportList } from '@/features/import/components/ImportList';
import { SavePanel } from '@/features/import/components/SavePanel';
import {
  useImportItems,
  useImportStatusPolling,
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

  // 5초 확인은 전체 목록의 정리 전 · 정리 중 카드로 한다 — 미분류 탭을 보고 있어도 이어진다
  const allItems = useImportItems('ALL');
  const pollingIds =
    allItems.data === undefined
      ? []
      : pollingItemIds(allItems.data.pages.flatMap((page) => page.items));
  useImportStatusPolling(pollingIds, () => setToast('completed'));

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
      <h1 className="px-16 pt-16 pb-16 typo-title-3-bold text-black">
        정리 현황
      </h1>
      <Tabs
        aria-label="정리 상태 목록"
        value={filter}
        onValueChange={handleFilterChange}
        className="gap-0"
      >
        {importFilterSchema.options.map((option) => (
          <Tab key={option} value={option} className="flex-1">
            {TAB_LABEL[option]}
          </Tab>
        ))}
      </Tabs>
      <div className="flex-1 bg-gray-50 px-20 py-16">
        <ImportList filter={filter} />
      </div>
      <div className="sticky bottom-80">
        {toast !== null && (
          <div className="absolute inset-x-20 bottom-full mb-12">
            <ImportToastMessage toast={toast} />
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

interface ImportToastMessageProps {
  toast: ImportToast;
}

function ImportToastMessage({ toast }: ImportToastMessageProps) {
  if (toast === 'saveFailed') {
    // ⚠️ 임시: 시안은 빨간 느낌표 아이콘인데 공용 Toast 에 그 변형이 없어 Cautionary 로 그린다 — 공용 Toast 를 맞추는 #33 에서 바꾼다
    return (
      <Toast variant="cautionary">
        링크를 저장하지 못했어요. 다시 시도해주세요.
      </Toast>
    );
  }
  return (
    <Toast variant="positive">
      <span className="flex items-center justify-between gap-8">
        정리가 완료됐어요.
        <Link
          href={ROUTES.collection}
          className="typo-label-1-normal-medium text-white/88 underline"
        >
          컬렉션에서 보기
        </Link>
      </span>
    </Toast>
  );
}
