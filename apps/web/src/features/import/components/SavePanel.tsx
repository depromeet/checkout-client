'use client';

/**
 * 가져오기 탭 아래의 링크 담기 영역 — 시안 `IMPORT-01 가져오기 탭 · 저장 중 · 저장 실패` · `IMPORT-03 저장 성공` 의 바닥 시트 모양.
 * 탭 화면에 늘 붙어 있는 영역이라 닫지 않는다(PRD 4-1 "저장 시트를 열지 않는다"). 손잡이를 누르거나 끌면 손잡이만 남기고 접었다 편다.
 * 위 모서리 12 · 그림자 `Spread/Medium` · 손잡이(36 × 4) · 제목 `Heading 2/Bold` · '남은 횟수' · 입력 묶음 · [링크 담기].
 * 입력 · 저장 흐름은 챗봇 [첫 링크 담기] 시트와 같이 쓰는 `SaveLinkForm` 이 맡는다.
 * 접으면 시안 `IMPORT-04 · 정리 현황 · 바텀시트 접음`(2982:44966)대로 손잡이 아래 빈 칸 34 를 남긴다.
 */
import { useId, useState } from 'react';

import { SaveLimitLabel } from '@/features/import/components/SaveLimitLabel';
import { SaveLinkForm } from '@/features/import/components/SaveLinkForm';
import { SheetHandle } from '@/features/import/components/SheetHandle';

interface SavePanelProps {
  /** 새로 저장했을 때 — 목록 맨 위 카드는 쿼리 훅이 붙인다 */
  onSaved: () => void;
  /** 입력 칸 아래에 그리지 않는 실패(연결 끊김 · 알 수 없는 오류 등) */
  onSaveFailed: () => void;
  /** 동의를 철회해 저장할 수 없을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
  /** 이미 저장한 링크 팝업의 [보러가기](컬렉션에 없는 저장물) — 화면이 목록을 전체로 바꾼다 */
  onViewImportList: () => void;
}

export function SavePanel({
  onSaved,
  onSaveFailed,
  onConsentRequired,
  onViewImportList,
}: SavePanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const bodyId = useId();
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className="rounded-t-12 bg-white shadow-spread-medium"
    >
      <SheetHandle
        collapsed={collapsed}
        controls={bodyId}
        onCollapsedChange={setCollapsed}
      />
      {/* ⚠️ C-56 예외: 접은 시트의 빈 칸 34 — 시안 칸 이름은 Safe Area 지만 기기 안전 영역은 아래 하단 탭이 비우므로
          기기 값이 아니라 시안 높이 그대로 둔다. 34 는 크기 토큰에 없다 */}
      {collapsed && <div aria-hidden="true" className="h-[34px]" />}
      {/* 접으면 손잡이만 남긴다 — 숨긴 칸은 키보드 · 화면 낭독기도 닿지 않는다 */}
      <div id={bodyId} hidden={collapsed}>
        <div className="flex h-56 items-center px-20">
          <h2 id={titleId} className="flex-1 typo-heading-2-bold text-gray-900">
            새로운 링크 담기
          </h2>
          <SaveLimitLabel />
        </div>
        <SaveLinkForm
          onSaved={onSaved}
          onSaveFailed={onSaveFailed}
          onConsentRequired={onConsentRequired}
          onViewImportList={onViewImportList}
          className="px-20 pt-8 pb-12"
        />
      </div>
    </section>
  );
}
