'use client';

/**
 * "메모가 필요해요" 카드 (PRD 4-1, 시안 5804:27003 · 메모 쓰는 중 5804:27040).
 * 칸을 누르면 칸 안에 [취소] · [저장]이 나오고 [저장]을 눌러야 저장한다. 쓴 것 없이 칸을 벗어나면 도로 들어간다.
 * 저장하지 못하면 쓴 글을 그대로 둔다. 동의를 철회한 동안은 칸을 꺼진 모양으로 두고 누르면 안내 창을 띄운다 (COMMON-03).
 */
import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { TextArea } from '@/components/text-area/TextArea';
import { isTypingKey } from '@/components/text-field/utils';
import {
  MEMO_MAX_LENGTH,
  type UpdateItemMemoResult,
} from '@/features/collection/api/update-item-memo.schema';
import { useUpdateItemMemo } from '@/features/collection/collection-queries';
import { AttentionCard } from '@/features/collection/components/AttentionCard';
import { ButtonSpinner } from '@/features/collection/components/ButtonSpinner';
import { attentionTitle, MEMO_LIMIT_ERROR } from '@/features/collection/utils';
import { isMemoAtLimit } from '@/features/import/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { AttentionItem } from '@/lib/api/get-attention-items.schema';
import { cn } from '@/lib/cn';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface AttentionMemoCardProps {
  item: AttentionItem;
  now: Date;
  /** 저장해서 접히는 중 — 접힐 때까지 저장 중 모양을 그대로 둔다 */
  isLeaving: boolean;
  isConsentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
  /** 저장했다 — 카드는 목록에서 빠지고, 화면이 알린다 */
  onSaved: (result: UpdateItemMemoResult) => void;
  /** 저장하지 못했다 — 화면이 알린다 */
  onSaveFailed: () => void;
}

const ACTION_CLASS =
  '-my-8 px-6 py-8 typo-body-2-normal-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900';

export function AttentionMemoCard({
  item,
  now,
  isLeaving,
  isConsentWithdrawn,
  onConsentRequired,
  onSaved,
  onSaveFailed,
}: AttentionMemoCardProps) {
  const updateMemo = useUpdateItemMemo(item.card.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const fieldRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  /** 쓰는 중인 글. 쓰고 있지 않으면 null */
  const [draft, setDraft] = useState<string | null>(null);
  const memo = draft ?? '';
  const isAtLimit = isMemoAtLimit(memo);
  const isSaving = updateMemo.isPending || isLeaving;

  // 쓴 것 없이 떠나면 도로 들어간다 — 돌아왔을 때 [취소] · [저장]이 남지 않게
  useCloseOnHide(() => {
    if (draft === '') setDraft(null);
  });

  // 200자에 닿아 칸 아래에 안내가 붙으면 키보드에 가리지 않게 올린다 — 안내는 그려진 뒤에야 있어 효과에서 한다(C-18 스크롤)
  useEffect(() => {
    const field = fieldRef.current;
    const isTyping = document.activeElement === textareaRef.current;
    if (isAtLimit && isTyping && field !== null)
      field.scrollIntoView({ block: 'nearest' });
  }, [isAtLimit]);

  const hideKeyboard = () => {
    if (textareaRef.current !== null) textareaRef.current.blur();
  };

  const handleFocus = () => {
    if (!isConsentWithdrawn && draft === null) setDraft('');
  };
  // [취소] · [저장]으로 옮긴 것은 칸을 벗어난 것이 아니다
  const handleBlur = (event: FocusEvent<HTMLTextAreaElement>) => {
    const field = fieldRef.current;
    if (field !== null && field.contains(event.relatedTarget)) return;
    if (draft === '') setDraft(null);
  };
  const handleCancel = () => {
    setDraft(null);
    hideKeyboard();
  };

  // 저장하면 이 카드가 목록에서 빠져 사라진다 — 사라진 뒤에도 알리도록 `mutate` 콜백 대신 프로미스로 받는다(C-25)
  const handleSave = async () => {
    const saving = updateMemo.mutateAsyncOnce(memo);
    if (saving === undefined) return;
    hideKeyboard();
    try {
      onSaved(await saving);
    } catch (error) {
      if (error instanceof Error) refetchMeOnConsentBlock(error);
      if (isConsentRequiredError(error)) onConsentRequired();
      else onSaveFailed();
    }
  };

  // 창을 닫으면 브라우저가 포커스를 열기 전 자리로 돌려보내, 꺼진 칸에 포커스가 남지 않게 먼저 뺀다
  const handleBlockedClick = (event: MouseEvent<HTMLTextAreaElement>) => {
    event.currentTarget.blur();
    onConsentRequired();
  };
  const handleBlockedKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isTypingKey(event)) return;
    event.currentTarget.blur();
    onConsentRequired();
  };

  return (
    <AttentionCard card={item.card} now={now}>
      <div ref={fieldRef}>
        <TextArea
          ref={textareaRef}
          aria-label={`${attentionTitle(item.card)} 메모`}
          placeholder="예: 거실 인테리어 참고"
          value={memo}
          readOnly={isConsentWithdrawn || isSaving}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onChange={(event) => setDraft(event.target.value)}
          aria-disabled={isConsentWithdrawn}
          onClick={isConsentWithdrawn ? handleBlockedClick : undefined}
          onKeyDown={isConsentWithdrawn ? handleBlockedKeyDown : undefined}
          aria-invalid={isAtLimit}
          helper={isAtLimit ? MEMO_LIMIT_ERROR : undefined}
          showCounter
          maxLength={MEMO_MAX_LENGTH}
          send={
            draft === null ? undefined : (
              // 글자 자리는 시안대로 두고 누를 자리만 넓힌다 — 오른쪽 끝 안쪽 여백만큼 바깥으로 뺀다
              <span className="-mr-6 flex">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleCancel}
                  className={cn(
                    ACTION_CLASS,
                    'text-gray-300',
                    isSaving && 'invisible',
                  )}
                >
                  취소
                </button>
                <button
                  type="button"
                  disabled={memo.trim() === '' || isSaving}
                  aria-busy={isSaving}
                  aria-label={isSaving ? '저장 중' : undefined}
                  onClick={handleSave}
                  className={cn(
                    ACTION_CLASS,
                    'grid place-items-center text-primary-500',
                    !isSaving && 'disabled:text-gray-200',
                  )}
                >
                  {/* 로딩으로 바뀌어도 버튼 크기가 그대로이게 글자 자리를 남긴다 */}
                  <span
                    className={cn(
                      'col-start-1 row-start-1',
                      isSaving && 'invisible',
                    )}
                  >
                    저장
                  </span>
                  {isSaving && (
                    <span className="col-start-1 row-start-1">
                      <ButtonSpinner size={16} />
                    </span>
                  )}
                </button>
              </span>
            )
          }
        />
      </div>
    </AttentionCard>
  );
}
