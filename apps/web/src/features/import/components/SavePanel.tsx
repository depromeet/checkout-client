'use client';

/**
 * 가져오기 탭 아래의 링크 담기 영역 — 시안 `IMPORT-01 가져오기 탭 · 저장 중 · 저장 실패` · `IMPORT-03 저장 성공` 의 바닥 시트 모양.
 * 탭 화면에 늘 붙어 있는 영역이라 닫지 않는다(PRD 4-1 "저장 시트를 열지 않는다"). 손잡이를 누르거나 끌면 손잡이만 남기고 접었다 편다.
 * 위 모서리 12 · 그림자 `Spread/Medium` · 손잡이(36 × 4) · 제목 `Heading 2/Bold` · '남은 횟수'(1~3개 · 다 쓰면 빨강) · 입력 묶음 · [링크 담기].
 * ⚠️ 임시: 접고 펴는 동작은 시안에 프레임이 없어 팀 결정(손잡이만 남김)대로 만들었다 — 디자인에 접힌 모양이 생기면 맞춘다.
 *
 * 저장 흐름(스펙 I-1 · 6절 저장): 새로 저장하면 입력을 비우고 `onSaved` 로 알린다(화면이 전체 탭으로 바꾼다),
 * 이미 저장한 링크면 팝업, 입력 오류는 칸 아래, 그 밖의 실패는 `onSaveFailed` 로 알리고 입력을 그대로 둔다.
 * 외부 AI 전송 동의를 철회한 동안은 [링크 담기]를 숨기지 않고, 누르면 저장하지 않고 `onConsentRequired` 로 알린다(PRD COMMON-03).
 * 철회를 다른 기기에서 해 이 화면이 모른 채 보냈다가 403 이 와도 같다 — 저장 실패 토스트 대신 안내 창.
 * 링크 형식은 칸에서 벗어나거나 붙여넣었을 때부터 보고, 그 뒤로는 고칠 때마다 다시 본다 — 치는 중에 빨갛게 하지 않으려고.
 */
import { useId, useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import type { ImportCard } from '@/features/import/api/import-card.schema';
import { DuplicateDialog } from '@/features/import/components/DuplicateDialog';
import { SaveInputGroup } from '@/features/import/components/SaveInputGroup';
import { SheetHandle } from '@/features/import/components/SheetHandle';
import type { SaveItemInput } from '@/features/import/import-api';
import { importQueries, useSaveItem } from '@/features/import/import-queries';
import {
  isSaveDisabled,
  type SaveErrorKind,
  saveLimitStatus,
  toSaveErrorKind,
  urlInputError,
} from '@/features/import/utils';
import {
  memberQueries,
  useRefetchMeOnConsentBlock,
} from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { cn } from '@/lib/cn';

const EMPTY_INPUT: SaveItemInput = { url: '', memo: '' };

/** 입력 칸 아래에 그리는 실패 — 나머지는 화면이 토스트로 알린다 */
const INLINE_ERRORS: ReadonlySet<SaveErrorKind> = new Set([
  'invalidUrl',
  'urlTooLong',
  'memoTooLong',
]);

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
  // 한도는 받지 못해도 입력은 켜 둔다 — 넘겼는지는 저장할 때 서버가 다시 판정한다(429). 그래서 경계로 감싸지 않는다(C-17 예외)
  const limits = useQuery(importQueries.limits());
  const saveItem = useSaveItem();
  // 틀(경계 밖)이라 내 정보 캐시를 읽기만 한다(C-17 예외 · C-63). 받기 전이면 보내 보고, 막히면 서버의 403 으로 안내 창을 띄운다
  const { data: me } = useQuery(memberQueries.me());
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [input, setInput] = useState(EMPTY_INPUT);
  const [serverError, setServerError] = useState<SaveErrorKind | null>(null);
  const [urlChecked, setUrlChecked] = useState(false);
  const [duplicate, setDuplicate] = useState<ImportCard | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const bodyId = useId();
  const titleId = useId();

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
    if (me !== undefined && isAiConsentWithdrawn(me)) {
      onConsentRequired();
      return;
    }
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
        refetchMeOnConsentBlock(error);
        const kind = toSaveErrorKind(error);
        if (INLINE_ERRORS.has(kind)) setServerError(kind);
        else if (kind === 'consentRequired') onConsentRequired();
        // 한도 초과는 쿼리 훅이 한도를 다시 받아 안내 문구가 대신한다
        else if (kind !== 'limitExceeded') onSaveFailed();
      },
    });
  };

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
          <Button className="w-full" disabled={disabled} onClick={handleSave}>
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
      {duplicate !== null && (
        <DuplicateDialog item={duplicate} onClose={() => setDuplicate(null)} />
      )}
    </section>
  );
}
