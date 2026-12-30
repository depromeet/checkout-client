'use client';

/**
 * 상세 메모 칸 — 쓰기 · 고치기 · 지우기 (INSIGHT-05, spec S-6).
 * 시안: 메모 새로 쓰기(3663:116589 · 3663:116864) · 메모 200자 초과(4005:21932) · 메모 삭제 토스트(4005:22089).
 * - 메모가 없어도 칸을 늘 보인다. 빈 칸은 시안대로 회색 바탕(Text Area Disabled 모양, 2942:21871)이고 포커스되면 흰 바탕이다. 칸 제목 오른쪽은 메모가 있으면 휴지통, 없으면 + (누르면 칸으로 옮겨 쓰기 시작).
 * - 칸을 벗어날 때 바뀐 것만 보낸다(사용자 결정 — 시안에 저장 버튼이 없다). 비우거나 공백만이면 지운 것과 같다.
 * - 지울 때는 확인 창 없이 지우고 스낵바 "메모를 삭제했어요." [실행취소] — 실행 취소는 지우기 전 메모로 다시 보낸다.
 * - 200자에서 더 입력되지 않고, 닿으면 칸 아래에 알린다(가져오기 저장 시트와 같은 기준 · 문구).
 *   쓰다가 닿으면 안내가 아래 고정 [원문 보기]에 가리지 않게 그 위로 올린다 — 시안(4005:21932)은 키보드가 CTA 를 덮어 칸 바로 아래 안내가 보인다.
 * - 동의를 철회한 동안은 읽기만 된다. 칸 · 버튼을 숨기지 않고 누르면 안내 창(COMMON-03). 모르고 보냈다가 403 이 와도 같다.
 *   칸은 시안 '정리 완료 · 동의 철회 후'(3177:30605)의 Text Area Disabled 모양이되 `disabled` 가 아닌 `aria-disabled` 로 둔다 —
 *   `disabled` 칸은 브라우저가 클릭을 보내지 않아 안내 창을 띄울 수 없다. 누르면 칸에서 포커스를 빼고 창을 띄운다 — 창을 닫으면 브라우저가
 *   열 때 포커스가 있던 곳으로 돌려보내, 칸에 남으면 꺼진 칸에 포커스가 남는다. 키보드로 들어온 칸에서 글자 · Enter 를 눌러도 같다(`isTypingKey`).
 * ⚠️ 임시 문구: 저장 실패 "메모를 저장하지 못했어요." 는 시안 · PRD 에 없어 사용자가 정한 임시 문구다
 */
import {
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from 'react';

import { IconButton } from '@/components/icon-button/IconButton';
import { PlusIcon } from '@/components/icons/PlusIcon';
import { TrashIcon } from '@/components/icons/TrashIcon';
import { TextArea } from '@/components/text-area/TextArea';
import { isTypingKey } from '@/components/text-field/utils';
import { useUpdateItemMemo } from '@/features/collection/collection-queries';
import {
  type DetailToast,
  canEditItem,
  isMissingItemError,
  memoChange,
} from '@/features/collection/utils';
import { isMemoAtLimit, MEMO_MAX_LENGTH } from '@/features/import/utils';
import { useRefetchMeOnConsentBlock } from '@/features/member/member-queries';
import { isConsentRequiredError } from '@/features/member/utils';
import type { ItemDetail } from '@/lib/api/get-item.schema';
import { bottomBarHeight } from '@/lib/bottom-bar';

const MEMO_PLACEHOLDER = '내용을 입력해주세요.';
const MEMO_LIMIT_ERROR = `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`;
const MEMO_DELETED = '메모를 삭제했어요.';
const MEMO_SAVE_FAILED = '메모를 저장하지 못했어요.';

interface CollectionItemMemoProps {
  item: ItemDetail;
  consentWithdrawn: boolean;
  /** 동의가 없어 막혔을 때 — 상세가 안내 창을 띄운다 */
  onConsentRequired: () => void;
  onNotify: (toast: DetailToast) => void;
}

export function CollectionItemMemo({
  item,
  consentWithdrawn,
  onConsentRequired,
  onNotify,
}: CollectionItemMemoProps) {
  const { mutate: updateMemo } = useUpdateItemMemo(item.itemId);
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // 쓰는 중인 글. null 이면 저장된 메모를 보인다 — 보내서 저장되면 비워 서버가 다듬은 값(앞뒤 공백 뺀)을 보인다.
  // 실패하면 쓴 글을 그대로 둔다
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? item.memo ?? '';
  const hasMemo = shown.trim() !== '';
  const editable = canEditItem(item);
  const readOnly = consentWithdrawn || !editable;
  const atLimit = isMemoAtLimit(shown);

  // ⚠️ C-18 스크롤: 쓰다가 200자에 닿아 칸 아래에 안내가 붙으면, 안내가 아래 고정 [원문 보기]에 가리지 않게 그 위로 올린다.
  // 안내는 그려진 뒤에야 있어 핸들러가 아닌 효과에서 한다. 포커스가 칸에 있을 때만 — 200자 메모를 열었을 때는 움직이지 않는다
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!atLimit || textarea === null || document.activeElement !== textarea)
      return;
    const helperId = textarea.getAttribute('aria-describedby');
    const helper = helperId === null ? null : document.getElementById(helperId);
    if (helper === null) return;
    // 고정 칸 높이는 기기 안전 영역에 따라 달라 그때 잰다(토큰 값이 아니다)
    helper.style.scrollMarginBottom = `${bottomBarHeight() ?? 0}px`;
    helper.scrollIntoView({ block: 'nearest' });
  }, [atLimit]);

  const handleError = (error: Error) => {
    refetchMeOnConsentBlock(error);
    if (isConsentRequiredError(error)) {
      onConsentRequired();
      return;
    }
    // 없는 저장물은 상세가 정리하고 돌아간다
    if (isMissingItemError(error)) return;
    onNotify({ message: MEMO_SAVE_FAILED, status: 'negative', undo: null });
  };

  /** `next` 로 저장한다. 지워졌으면 `restore` 로 되살리는 [실행취소] 스낵바를 띄운다 */
  const send = (next: string | null, restore: string | null) => {
    updateMemo(next, {
      onSuccess: ({ memo }) => {
        setDraft(null);
        if (memo === null && restore !== null)
          onNotify({
            message: MEMO_DELETED,
            status: 'default',
            undo: () => send(restore, null),
          });
      },
      onError: handleError,
    });
  };

  const handleBlur = () => {
    if (draft === null) return;
    const change = memoChange(item.memo, draft);
    if (change === 'none') setDraft(null);
    else send(change === 'delete' ? null : draft, item.memo);
  };

  const handleDelete = () => {
    if (consentWithdrawn) {
      onConsentRequired();
      return;
    }
    // 저장 전 글이어도 서버에 지우기를 보낸다 — 칸을 벗어나며 보낸 저장이 먼저 끝나도 그 뒤에 지운다(요청은 차례대로 간다).
    // 되살릴 메모는 지금 보이는 글이다
    send(null, shown);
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

  const handleWrite = () => {
    if (consentWithdrawn) onConsentRequired();
    else if (textareaRef.current !== null) textareaRef.current.focus();
  };

  return (
    <div className="pt-16">
      <div className="flex items-center justify-between gap-12">
        <h2 className="px-2 typo-body-2-reading-bold text-gray-900">메모</h2>
        {/* 정리 전 · 정리 중은 시안(4056:22757 · 4056:22833)대로 버튼을 꺼진 채 보인다(#269) */}
        <IconButton
          variant="ghost"
          size="small"
          icon={hasMemo ? TrashIcon : PlusIcon}
          aria-label={hasMemo ? '메모 지우기' : '메모 쓰기'}
          disabled={!editable}
          // 칸에서 바로 누르면 칸을 벗어나지 않게 해, 저장과 지우기가 한꺼번에 가지 않게 한다
          onMouseDown={(event) => event.preventDefault()}
          onClick={hasMemo ? handleDelete : handleWrite}
        />
      </div>
      <TextArea
        ref={textareaRef}
        aria-label="메모"
        placeholder={MEMO_PLACEHOLDER}
        value={shown}
        readOnly={readOnly}
        // 정리 전 · 정리 중은 쓸 수 없다(서버 409) — 시안 Text Area Disabled(4056:22757 · 4056:22833)
        disabled={!editable}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={handleBlur}
        // 동의 철회 중에는 꺼진 모양으로 두고, 누르면 안내 창 (COMMON-03 막은 버튼은 숨기지 않는다)
        aria-disabled={consentWithdrawn}
        onClick={consentWithdrawn ? handleBlockedClick : undefined}
        onKeyDown={consentWithdrawn ? handleBlockedKeyDown : undefined}
        resting={hasMemo ? 'default' : 'muted'}
        aria-invalid={atLimit}
        helper={atLimit ? MEMO_LIMIT_ERROR : undefined}
        showCounter
        maxLength={MEMO_MAX_LENGTH}
        className="mt-10"
      />
    </div>
  );
}
