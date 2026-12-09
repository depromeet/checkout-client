'use client';

/**
 * 가져오기 탭 아래의 링크 담기 영역 — 시안 `IMPORT-01 가져오기 탭 · 저장 중 · 저장 실패` · `IMPORT-03 저장 성공` 의 바닥 시트 모양.
 * 탭 화면에 늘 붙어 있는 영역이라 닫지 않는다(PRD 4-1 "저장 시트를 열지 않는다"). 손잡이를 누르거나 끌면 손잡이만 남기고 접었다 편다.
 * 위 모서리 12 · 그림자 `Spread/Medium` · 손잡이(36 × 4) · 제목 `Heading 2/Bold` · '남은 횟수' · 입력 묶음 · [링크 담기].
 * 입력 · 저장 흐름은 챗봇 [첫 링크 담기] 시트와 같이 쓰는 `SaveLinkForm` 이 맡는다.
 * ⚠️ 임시: 접고 펴는 동작은 시안에 프레임이 없어 팀 결정(손잡이만 남김)대로 만들었다 — 디자인에 접힌 모양이 생기면 맞춘다.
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
}

export function SavePanel({
  onSaved,
  onSaveFailed,
  onConsentRequired,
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
          className="px-20 pt-8 pb-12"
        />
      </div>
    </section>
  );
}
