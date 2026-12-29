'use client';

/**
 * 링크 담기 입력 묶음과 [링크 담기] — 가져오기 탭 아래 담기 영역(`SavePanel`)과 챗봇 [첫 링크 담기] 시트(CHAT-05), 컬렉션 링크로 담기 시트(`SaveLinkSheet`)가 같이 쓴다.
 * 컬렉션 시트는 시안대로 버튼이 [취소] · [담기]이고 입력 묶음과 버튼 사이가 40 이다.
 * 시안 `Save Input Group` + CTA [링크 담기](저장 중이면 로딩 · "담는 중"). 입력 묶음과 버튼 사이 20(입력 아래 8 + 버튼 위 12).
 *
 * 저장 흐름(스펙 I-1 · 6절 저장): 새로 저장하면 입력을 비우고 `onSaved` 로 알린다,
 * 이미 저장한 링크면 팝업, 입력 오류는 칸 아래, 그 밖의 실패는 `onSaveFailed` 로 알리고 입력을 그대로 둔다.
 * 외부 AI 전송 동의를 철회한 동안은 [링크 담기]를 숨기지 않고, 누르면 저장하지 않고 `onConsentRequired` 로 알린다(PRD COMMON-03).
 * 입력 칸은 꺼진 모양으로 입력을 막고, 누르면 같은 안내를 알린다(`SaveInputGroup`) — 칸이 비면 [링크 담기]도 꺼져(시안 2912:18565) 칸이 안내 창으로 가는 길이다.
 * 철회를 다른 기기에서 해 이 화면이 모른 채 보냈다가 403 이 와도 같다 — 저장 실패 토스트 대신 안내 창.
 * 링크 형식은 칸에서 벗어나거나 붙여넣었을 때부터 보고, 그 뒤로는 고칠 때마다 다시 본다 — 치는 중에 빨갛게 하지 않으려고.
 */
import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import { DuplicateDialog } from '@/features/import/components/DuplicateDialog';
import { SaveInputGroup } from '@/features/import/components/SaveInputGroup';
import type { SaveItemInput } from '@/features/import/import-api';
import { useSaveItem } from '@/features/import/import-queries';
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
import type { ImportCard } from '@/lib/api/import-card.schema';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';

const EMPTY_INPUT: SaveItemInput = { url: '', memo: '' };

/** 입력 칸 아래에 그리는 실패 — 나머지는 쓰는 쪽이 토스트로 알린다 */
const INLINE_ERRORS: ReadonlySet<SaveErrorKind> = new Set([
  'invalidUrl',
  'urlTooLong',
  'memoTooLong',
]);

interface SaveLinkFormProps {
  /** 메모 칸 안내 문구 — 컬렉션 링크로 담기 시트만 다르다 */
  memoPlaceholder?: string;
  /** 저장 버튼 글자 — 컬렉션 링크로 담기 시트만 다르다 */
  saveLabel?: string;
  /** 주면 저장 버튼 왼쪽에 [취소]를 같은 폭으로 둔다 — 누르면 입력을 비우고 부른다 */
  onCancel?: () => void;
  /** 입력 묶음과 버튼 사이 간격 — 컬렉션 링크로 담기 시트만 시안이 40 이다 */
  buttonGap?: 20 | 40;
  /** 새로 저장했을 때 — 목록 맨 위 카드 · 채팅 다시 받기는 쿼리 훅이 한다 */
  onSaved: () => void;
  /** 입력 칸 아래에 그리지 않는 실패(연결 끊김 · 알 수 없는 오류 등) */
  onSaveFailed: () => void;
  /** 동의를 철회해 저장할 수 없을 때 — 쓰는 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
  /** 가져오기 탭 안이면 이미 저장한 링크 팝업의 [보러가기]가 목록을 전체로 바꿀 때 부른다. 다른 탭이면 `null` (`DuplicateDialog`) */
  onViewImportList: (() => void) | null;
  /** 자리 (C-60) */
  className?: string;
}

export function SaveLinkForm({
  memoPlaceholder = '내용을 입력해주세요.',
  saveLabel = '링크 담기',
  onCancel,
  buttonGap = 20,
  onSaved,
  onSaveFailed,
  onConsentRequired,
  onViewImportList,
  className,
}: SaveLinkFormProps) {
  // 한도는 받지 못해도 입력은 켜 둔다 — 넘겼는지는 저장할 때 서버가 다시 판정한다(429). 그래서 경계로 감싸지 않는다(C-17 예외)
  const limits = useQuery(itemQueries.limits());
  const saveItem = useSaveItem();
  // 경계 밖이라 내 정보 캐시를 읽기만 한다(C-17 예외). 받기 전이면 보내 보고, 막히면 서버의 403 으로 안내 창을 띄운다
  const { data: me } = useQuery(memberQueries.me());
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const consentWithdrawn = me !== undefined && isAiConsentWithdrawn(me);
  const [input, setInput] = useState(EMPTY_INPUT);
  const [serverError, setServerError] = useState<SaveErrorKind | null>(null);
  const [urlChecked, setUrlChecked] = useState(false);
  const [duplicate, setDuplicate] = useState<ImportCard | null>(null);

  // 저장하면 I-1 응답의 한도로 캐시가 바뀐다 — 늘 I-4 캐시 하나만 본다
  const save = limits.data === undefined ? null : limits.data.save;
  const exhausted = save !== null && saveLimitStatus(save).exhausted;
  const urlError = urlChecked ? urlInputError(input.url) : null;
  const disabled =
    isSaveDisabled(input.url, input.memo, exhausted) ||
    urlError !== null ||
    saveItem.isPending;

  const handleInputChange = (next: SaveItemInput) => {
    setInput(next);
    setServerError(null);
  };

  const clearInput = () => {
    setInput(EMPTY_INPUT);
    setUrlChecked(false);
  };

  const handleCancel = (cancel: () => void) => {
    clearInput();
    setServerError(null);
    cancel();
  };

  const handleSave = () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    saveItem.mutate(input, {
      onSuccess: (result) => {
        if (result.alreadySaved) {
          setDuplicate(result.item);
          return;
        }
        clearInput();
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
    <div
      className={cn(
        'flex flex-col',
        buttonGap === 40 ? 'gap-40' : 'gap-20',
        className,
      )}
    >
      <SaveInputGroup
        memoPlaceholder={memoPlaceholder}
        value={input}
        onValueChange={handleInputChange}
        error={urlError === null ? serverError : urlError}
        save={save}
        onUrlCheck={() => setUrlChecked(true)}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={onConsentRequired}
      />
      <div className="flex gap-8 *:flex-1">
        {onCancel !== undefined && (
          <Button
            variant="secondary"
            disabled={saveItem.isPending}
            onClick={() => handleCancel(onCancel)}
          >
            취소
          </Button>
        )}
        <Button disabled={disabled} onClick={handleSave}>
          {saveItem.isPending ? (
            <span className="flex items-center gap-6">
              <LoadingIndicator size={20} />
              담는 중
            </span>
          ) : (
            saveLabel
          )}
        </Button>
      </div>
      {duplicate !== null && (
        <DuplicateDialog
          item={duplicate}
          onViewImportList={onViewImportList}
          onClose={() => setDuplicate(null)}
        />
      )}
    </div>
  );
}
