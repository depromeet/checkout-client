import type { MouseEvent } from 'react';

import { ButtonSpinner } from '@/features/collection/components/ButtonSpinner';
import { cn } from '@/lib/cn';

interface MemoActionsProps {
  onCancel: () => void;
  onSave: () => void;
  isSaving: boolean;
  canSave: boolean;
}

const ACTION_CLASS =
  '-my-8 px-6 py-8 typo-body-2-normal-bold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-gray-900';

/**
 * 누르는 사이 칸에서 포커스가 빠지지 않게 한다 — 사파리는 버튼으로 옮겨 간 것을 알려 주지 않아,
 * 고치지 않은 칸은 쓰기를 끝낸 것으로 보고 버튼이 눌리기 전에 사라진다
 */
const keepFieldFocus = (event: MouseEvent) => event.preventDefault();

/**
 * 메모를 쓰는 동안 칸 안 오른쪽 아래의 [취소] · [저장] (시안 5804:27341 · 5804:27040). `TextArea` 의 `send` 자리에 넣는다.
 * 저장하는 동안에는 [저장] 글자 대신 로딩 표시를 두고 [취소]를 감춘다 (디자인 프로토타입 12/30)
 */
export function MemoActions({
  onCancel,
  onSave,
  isSaving,
  canSave,
}: MemoActionsProps) {
  return (
    // 글자 자리는 시안대로 두고 누를 자리만 넓힌다 — 오른쪽 끝 안쪽 여백만큼 바깥으로 뺀다
    <span className="-mr-6 flex">
      <button
        type="button"
        disabled={isSaving}
        onMouseDown={keepFieldFocus}
        onClick={onCancel}
        className={cn(ACTION_CLASS, 'text-gray-300', isSaving && 'invisible')}
      >
        취소
      </button>
      <button
        type="button"
        disabled={!canSave || isSaving}
        aria-busy={isSaving}
        aria-label={isSaving ? '저장 중' : undefined}
        onMouseDown={keepFieldFocus}
        onClick={onSave}
        className={cn(
          ACTION_CLASS,
          'grid place-items-center text-primary-500',
          !isSaving && 'disabled:text-gray-200',
        )}
      >
        {/* 로딩으로 바뀌어도 버튼 크기가 그대로이게 글자 자리를 남긴다 */}
        <span
          className={cn('col-start-1 row-start-1', isSaving && 'invisible')}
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
  );
}
