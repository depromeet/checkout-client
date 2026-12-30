'use client';

/**
 * 상세 메모 칸 — 쓰기 · 고치기 · 지우기 (INSIGHT-05, spec S-6).
 * 시안: 기본 5804:27635 · 메모 있음 5804:27645 · 편집 중 5804:27310 · 200자 5804:27341 · 저장하지 않고 나가기 5804:27407 · 삭제 토스트 5804:27443.
 * - 칸을 누르면 쓰기 시작하고 칸 안에 [취소] · [저장]이 나온다. [저장]을 눌러야 저장한다. 고친 것 없이 칸을 벗어나면 쓰기를 끝낸다.
 * - 고치고 저장하지 않은 채 뒤로 가면 나갈지 묻는다(`useLeaveGuard`).
 * - 글자를 고치지 않고 [저장]을 눌러도 보낸다. 하루 분류 횟수를 다 쓴 날 쓴 메모를 분류하는 방법이다(PROCESS-02).
 * - 비우거나 공백만 남기고 저장하면 지운 것과 같다. 지우면 스낵바 [실행취소]로 지우기 전 메모를 되살린다.
 * - 200자에서 더 입력되지 않고 칸 아래에 알린다. [저장]은 켜 둔다.
 * - 동의를 철회한 동안은 읽기만 된다. 칸 · 버튼을 숨기지 않고 누르면 안내 창(COMMON-03). 모르고 보냈다가 403 이 와도 같다.
 *   `disabled` 칸은 브라우저가 클릭을 보내지 않아 `aria-disabled` 로 두고, 누르면 포커스를 빼고 창을 띄운다 —
 *   창을 닫으면 브라우저가 열 때 포커스가 있던 곳으로 돌려보내, 꺼진 칸에 포커스가 남는다.
 */
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  useRef,
} from 'react';

import { Button } from '@/components/button/Button';
import { Dialog } from '@/components/dialog/Dialog';
import { TextArea } from '@/components/text-area/TextArea';
import { isTypingKey } from '@/components/text-field/utils';
import { MEMO_MAX_LENGTH } from '@/features/collection/api/update-item-memo.schema';
import { useUpdateItemMemo } from '@/features/collection/collection-queries';
import { MemoActions } from '@/features/collection/components/MemoActions';
import { useLeaveGuard } from '@/features/collection/useLeaveGuard';
import {
  type DetailToast,
  hasMemo,
  isMemoChanged,
  isMissingItemError,
  MEMO_LIMIT_ERROR,
} from '@/features/collection/utils';
import { isMemoAtLimit } from '@/features/import/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';

const TOAST = {
  saved: { message: '메모를 저장했어요.', status: 'positive', undo: null },
  failed: {
    message: '메모를 저장하지 못했어요.',
    status: 'negative',
    undo: null,
  },
} as const satisfies Record<string, DetailToast>;

interface CollectionItemMemoProps {
  item: ItemDetail;
  /** 쓰는 중인 글. 쓰고 있지 않으면 null — 쓰는 동안 [보러가기]를 숨기려고 상세가 쥔다 */
  draft: string | null;
  onDraftChange: (draft: string | null) => void;
  consentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 상세가 안내 창을 띄운다 */
  onConsentRequired: () => void;
  onNotify: (toast: DetailToast) => void;
  /** 저장하지 않고 나가기를 골랐다 — 상세에 들어오기 전 화면으로 돌아간다 */
  onLeave: () => void;
}

export function CollectionItemMemo({
  item,
  draft,
  onDraftChange,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
  onLeave,
}: CollectionItemMemoProps) {
  const { mutate: updateMemo, isPending } = useUpdateItemMemo(item.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const isEditing = draft !== null;
  const isDirty = isEditing && isMemoChanged(item.memo, draft);
  const shown = draft ?? item.memo ?? '';
  const isAtLimit = isEditing && isMemoAtLimit(shown);
  const { isAsking, keepWriting, leave } = useLeaveGuard(isDirty, () =>
    onDraftChange(null),
  );

  const finishEditing = () => {
    onDraftChange(null);
    if (textareaRef.current !== null) textareaRef.current.blur();
  };

  /** `next` 로 저장한다. 지웠으면 지우기 전 메모(`previous`)를 되살리는 스낵바를 띄운다 */
  const send = (next: string | null, previous: string | null) => {
    updateMemo(next, {
      onSuccess: ({ memo }) => {
        finishEditing();
        onNotify(
          memo === null
            ? {
                message: '메모를 삭제했어요.',
                status: 'default',
                undo: () => send(previous, null),
              }
            : TOAST.saved,
        );
      },
      onError: (error) => {
        refetchMeOnConsentBlock(error);
        if (isConsentRequiredError(error)) onConsentRequired();
        // 없는 저장물은 상세가 정리하고 돌아간다
        else if (!isMissingItemError(error)) onNotify(TOAST.failed);
      },
    });
  };

  const handleFocus = () => {
    if (!consentWithdrawn && !isEditing) onDraftChange(item.memo ?? '');
  };

  // 고친 것 없이 칸 밖으로 나가면 쓰기를 끝낸다 — [취소] · [저장]으로 옮긴 것은 나간 것이 아니다
  const handleBlur = (event: FocusEvent<HTMLTextAreaElement>) => {
    const field = fieldRef.current;
    if (field !== null && field.contains(event.relatedTarget)) return;
    if (isEditing && !isDirty) onDraftChange(null);
  };

  const handleSave = () => {
    if (draft === null) return;
    const next = draft.trim() === '' ? null : draft;
    // 글자가 그대로여도 보낸다 — 하루 분류 횟수를 다 쓴 날 쓴 메모는 다시 저장해야 분류한다 (PROCESS-02, spec S-6)
    if (next === null && !hasMemo(item)) finishEditing();
    else send(next, item.memo);
  };

  const handleBlockedClick = (event: MouseEvent<HTMLTextAreaElement>) => {
    event.currentTarget.blur();
    onConsentRequired();
  };
  // 키보드로 들어와 쓰려고 하면 누를 때와 같이 알린다
  const handleBlockedKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isTypingKey(event)) return;
    event.currentTarget.blur();
    onConsentRequired();
  };

  return (
    <div className="pt-16" data-modal-history={isDirty ? '' : undefined}>
      <div className="flex items-center justify-between gap-12">
        <h2 className="typo-body-2-reading-bold text-gray-900">메모</h2>
        {hasMemo(item) && !isEditing && (
          <button
            type="button"
            aria-label="메모 삭제"
            disabled={isPending}
            onClick={() =>
              consentWithdrawn ? onConsentRequired() : send(null, item.memo)
            }
            // 누를 자리를 넓히되 글자 자리는 그대로 — 안쪽 여백만큼 바깥으로 뺀다
            className="-m-10 rounded-8 p-10 typo-label-1-normal-medium text-gray-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900"
          >
            삭제
          </button>
        )}
      </div>
      <div ref={fieldRef}>
        <TextArea
          ref={textareaRef}
          aria-label="메모"
          placeholder="내용을 입력해주세요"
          value={shown}
          readOnly={consentWithdrawn || isPending}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(event) => onDraftChange(event.target.value)}
          aria-disabled={consentWithdrawn}
          onClick={consentWithdrawn ? handleBlockedClick : undefined}
          onKeyDown={consentWithdrawn ? handleBlockedKeyDown : undefined}
          aria-invalid={isAtLimit}
          helper={isAtLimit ? MEMO_LIMIT_ERROR : undefined}
          showCounter
          maxLength={MEMO_MAX_LENGTH}
          send={
            isEditing ? (
              <MemoActions
                onCancel={finishEditing}
                onSave={handleSave}
                isSaving={isPending}
                canSave
              />
            ) : undefined
          }
          className="mt-8"
        />
      </div>
      <Dialog
        open={isAsking}
        onOpenChange={keepWriting}
        variant="double"
        title="메모를 저장하지 않고 나갈까요?"
        actions={
          <>
            <Button
              variant="secondary"
              size="medium"
              onClick={() => leave(onLeave)}
            >
              나가기
            </Button>
            <Button size="medium" onClick={keepWriting}>
              계속 쓰기
            </Button>
          </>
        }
      >
        지금 나가면 쓰던 내용이 사라져요.
      </Dialog>
    </div>
  );
}
