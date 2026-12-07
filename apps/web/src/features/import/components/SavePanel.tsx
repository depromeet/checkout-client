'use client';

/**
 * 가져오기 탭 아래의 링크 담기 영역 — 시안 `IMPORT-01 가져오기 탭 · 저장 중 · 저장 실패` · `IMPORT-03 저장 성공` 의 바닥 시트 모양.
 * 탭 화면에 늘 붙어 있는 영역이라 닫지 않는다(PRD 4-1 "저장 시트를 열지 않는다"). 손잡이를 누르거나 끌면 손잡이만 남기고 접었다 편다.
 * 위 모서리 12 · 그림자 `Spread/Medium` · 손잡이(36 × 4) · 제목 `Heading 2/Bold` · '남은 횟수'(1~3개 · 다 쓰면 빨강) · 입력 묶음 · [링크 담기].
 * ⚠️ 임시: 접고 펴는 동작은 시안에 프레임이 없어 팀 결정(손잡이만 남김)대로 만들었다 — 디자인에 접힌 모양이 생기면 맞춘다.
 *
 * 저장 흐름(스펙 I-1 · 6절 저장): 새로 저장하면 입력을 비우고 `onSaved` 로 알린다(화면이 전체 탭으로 바꾼다),
 * 이미 저장한 링크면 팝업, 입력 오류는 칸 아래, 그 밖의 실패는 `onSaveFailed` 로 알리고 입력을 그대로 둔다.
 * 링크 형식은 칸에서 벗어나거나 붙여넣었을 때부터 보고, 그 뒤로는 고칠 때마다 다시 본다 — 치는 중에 빨갛게 하지 않으려고.
 */
import { type PointerEvent, useId, useRef, useState } from 'react';

import { Button } from '@/components/button/Button';
import type { ImportCard } from '@/features/import/api/import-card.schema';
import { DuplicateDialog } from '@/features/import/components/DuplicateDialog';
import { LoadingIndicator } from '@/features/import/components/LoadingIndicator';
import { SaveInputGroup } from '@/features/import/components/SaveInputGroup';
import type { SaveItemInput } from '@/features/import/import-api';
import { useImportLimits, useSaveItem } from '@/features/import/import-queries';
import {
  isSaveDisabled,
  type SaveErrorKind,
  saveLimitStatus,
  toSaveErrorKind,
  urlInputError,
} from '@/features/import/utils';
import { cn } from '@/lib/cn';

const EMPTY_INPUT: SaveItemInput = { url: '', memo: '' };

/** 입력 칸 아래에 그리는 실패 — 나머지는 화면이 토스트로 알린다 */
const INLINE_ERRORS: ReadonlySet<SaveErrorKind> = new Set([
  'invalidUrl',
  'urlTooLong',
  'memoTooLong',
]);

/** 손잡이를 이만큼 넘게 끌어야 접거나 편다 — 이보다 짧으면 누른 것으로 본다 */
const DRAG_THRESHOLD_PX = 24;

interface SavePanelProps {
  /** 새로 저장했을 때 — 목록 맨 위 카드는 쿼리 훅이 붙인다 */
  onSaved: () => void;
  /** 입력 칸 아래에 그리지 않는 실패(연결 끊김 · 알 수 없는 오류 등) */
  onSaveFailed: () => void;
}

export function SavePanel({ onSaved, onSaveFailed }: SavePanelProps) {
  const limits = useImportLimits();
  const saveItem = useSaveItem();
  const [input, setInput] = useState(EMPTY_INPUT);
  const [serverError, setServerError] = useState<SaveErrorKind | null>(null);
  const [urlChecked, setUrlChecked] = useState(false);
  const [duplicate, setDuplicate] = useState<ImportCard | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const bodyId = useId();

  // 저장하면 I-1 응답의 한도로 캐시가 바뀐다 — 늘 I-4 캐시 하나만 본다
  const save = limits.data === undefined ? null : limits.data.save;
  const limitStatus = save === null ? null : saveLimitStatus(save);
  const exhausted = limitStatus !== null && limitStatus.exhausted;
  const urlError = urlChecked ? urlInputError(input.url) : null;
  const disabled =
    isSaveDisabled(input.url, input.memo, exhausted) ||
    urlError !== null ||
    saveItem.isPending;

  const handleInputChange = (next: SaveItemInput) => {
    setInput(next);
    setServerError(null);
  };

  const handleSave = () => {
    saveItem.mutate(input, {
      onSuccess: (result) => {
        if (result.alreadySaved) {
          setDuplicate(result.item);
          return;
        }
        setInput(EMPTY_INPUT);
        setUrlChecked(false);
        onSaved();
      },
      onError: (error) => {
        const kind = toSaveErrorKind(error);
        if (INLINE_ERRORS.has(kind)) setServerError(kind);
        // 한도 초과는 쿼리 훅이 한도를 다시 받아 안내 문구가 대신한다
        else if (kind !== 'limitExceeded') onSaveFailed();
      },
    });
  };

  return (
    <section
      aria-labelledby="save-panel-title"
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
          <h2
            id="save-panel-title"
            className="flex-1 typo-heading-2-bold text-gray-900"
          >
            새로운 링크 담기
          </h2>
          {limitStatus !== null && (
            <p
              className={cn(
                'typo-body-2-normal-regular',
                limitStatus.emphasized ? 'text-primary-500' : 'text-gray-500',
              )}
            >
              {limitStatus.label}
            </p>
          )}
        </div>
        <div className="px-20 py-8">
          <SaveInputGroup
            value={input}
            onValueChange={handleInputChange}
            error={urlError === null ? serverError : urlError}
            save={save}
            onUrlCheck={() => setUrlChecked(true)}
          />
        </div>
        <div className="px-20 py-12">
          {/* ⚠️ 임시 C-60 예외: 시안 버튼은 `color/primary`(#ff4524 = primary-500)인데 공용 Button 의 solid 는 아직 파랑이다.
              공용 Button 에 primary 변형이 들어오면(#57) `variant="primary"` 로 바꾸고 이 색을 지운다 */}
          <Button
            variant="solid"
            size="large"
            className="w-full bg-primary-500"
            disabled={disabled}
            onClick={handleSave}
          >
            {saveItem.isPending ? (
              <span className="flex items-center gap-6">
                <LoadingIndicator />
                담는 중
              </span>
            ) : (
              '링크 담기'
            )}
          </Button>
        </div>
      </div>
      <DuplicateDialog item={duplicate} onClose={() => setDuplicate(null)} />
    </section>
  );
}

interface SheetHandleProps {
  collapsed: boolean;
  /** 접고 펴는 영역의 id */
  controls: string;
  onCollapsedChange: (collapsed: boolean) => void;
}

/** 손잡이 — 누르면 접고 펴고, 아래로 끌면 접고 위로 끌면 편다 */
function SheetHandle({
  collapsed,
  controls,
  onCollapsedChange,
}: SheetHandleProps) {
  const dragStartY = useRef<number | null>(null);
  // 끌기가 끝나면 브라우저가 click 도 보낸다 — 끌어서 정한 것을 누르기가 되돌리지 않게 한 번 넘긴다
  const skipClick = useRef(false);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const start = dragStartY.current;
    dragStartY.current = null;
    if (start === null) return;
    const delta = event.clientY - start;
    if (Math.abs(delta) < DRAG_THRESHOLD_PX) return;
    skipClick.current = true;
    onCollapsedChange(delta > 0);
  };

  const handleClick = () => {
    if (skipClick.current) {
      skipClick.current = false;
      return;
    }
    onCollapsedChange(!collapsed);
  };

  return (
    <button
      type="button"
      aria-label={collapsed ? '링크 담기 영역 펼치기' : '링크 담기 영역 접기'}
      aria-expanded={!collapsed}
      aria-controls={controls}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onClick={handleClick}
      className="flex w-full touch-none justify-center rounded-t-12 py-8 focus-visible:outline-2 focus-visible:outline-gray-900"
    >
      <span className="h-4 w-dimension-36 rounded-full bg-gray-200" />
    </button>
  );
}
