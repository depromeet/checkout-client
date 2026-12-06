/**
 * 링크 · 메모 입력 묶음 — 디자인 시스템 Patterns `Save Input Group` · 가져오기 화면 시안 `IMPORT-01 바텀시트`.
 * 시트 제목 · '남은 횟수' · [링크 담기]는 시안에서 Bottom Sheet 의 머리 · 바닥이라 화면(#43)이 붙인다.
 * 버튼을 끌지는 `isSaveDisabled` 로 화면이 정한다.
 * 값은 화면이 쥔다(C-62) — 저장에 성공하면 비우고, 실패하면 그대로 둔다(PRD 4-1). 입력을 고치면 서버 오류(`error`)를 지우는 것도 화면이다.
 * ⚠️ 임시: 입력칸은 공용 `Textfield` · `Textarea` 로 그린다 — 시안의 오류 테두리(빨강) · 꺼진 바탕(회색)이 공용 컴포넌트에 없어
 * 오류는 아래 글자로만, 한도를 다 쓰면 입력만 끈다. 공용 입력칸을 시안에 맞추는 #33 에서 맞춘다.
 */
import { useId } from 'react';

import { Textarea } from '@/components/textarea/Textarea';
import { Textfield } from '@/components/textfield/Textfield';
import type { ItemDailyLimit } from '@/features/import/api/import-card.schema';
import type { SaveItemInput } from '@/features/import/import-api';
import {
  isMemoTooLong,
  MEMO_MAX_LENGTH,
  memoLength,
  type SaveErrorKind,
  saveLimitStatus,
} from '@/features/import/utils';

// 가져오기 화면 시안(IMPORT-01 바텀시트 · 입력 오류) 문구
const URL_ERROR: Partial<Record<SaveErrorKind, string>> = {
  invalidUrl: '링크 주소가 맞는지 확인해 주세요.',
  urlTooLong: '링크가 너무 길어요. 주소를 다시 확인해 주세요.',
};
const MEMO_ERROR = '메모는 200자까지 입력할 수 있어요.';

interface SaveInputGroupProps {
  value: SaveItemInput;
  onValueChange: (value: SaveItemInput) => void;
  /** 마지막 저장의 실패(`toSaveErrorKind`). 입력 칸 아래에 보일 것만 고른다, 없으면 null */
  error: SaveErrorKind | null;
  /** 오늘 저장 한도 (I-4 `save` · I-1 `saveLimit`) */
  save: ItemDailyLimit;
}

export function SaveInputGroup({
  value,
  onValueChange,
  error,
  save,
}: SaveInputGroupProps) {
  const urlErrorId = useId();
  const memoErrorId = useId();

  const { exhausted } = saveLimitStatus(save);
  const urlError = error === null ? undefined : URL_ERROR[error];
  const memoError =
    isMemoTooLong(value.memo) || error === 'memoTooLong'
      ? MEMO_ERROR
      : undefined;

  return (
    <div className="flex flex-col gap-8">
      {exhausted && (
        <p className="typo-label-1-normal-medium text-gray-500">
          {`하루에 ${save.limit}개까지 담아둘 수 있어요. 내일 다시 담아주세요.`}
        </p>
      )}
      <Textfield
        aria-label="링크"
        placeholder="담아둘 링크를 붙여넣어 주세요."
        value={value.url}
        onChange={(event) =>
          onValueChange({ ...value, url: event.target.value })
        }
        disabled={exhausted}
        aria-invalid={urlError !== undefined}
        aria-describedby={urlError === undefined ? undefined : urlErrorId}
      />
      <FieldError id={urlErrorId} message={urlError} />
      <Textarea
        aria-label="메모"
        placeholder="내용을 입력해주세요"
        rows={3}
        value={value.memo}
        onChange={(event) =>
          onValueChange({ ...value, memo: event.target.value })
        }
        disabled={exhausted}
        aria-invalid={memoError !== undefined}
        aria-describedby={memoError === undefined ? undefined : memoErrorId}
        trailing={
          <span className="ml-auto typo-caption-1-regular text-gray-400">
            {`${memoLength(value.memo)}/${MEMO_MAX_LENGTH}`}
          </span>
        }
      />
      <FieldError id={memoErrorId} message={memoError} />
    </div>
  );
}

interface FieldErrorProps {
  id: string;
  message: string | undefined;
}

/** 입력 칸 아래 빨간 글자 — 시안 `Caption 1/Regular` · `negative`(#ff4242). 바뀌면 화면 낭독기가 읽는다 */
function FieldError({ id, message }: FieldErrorProps) {
  return (
    <p
      id={id}
      aria-live="polite"
      className="typo-caption-1-regular text-foreground-negative-primary empty:hidden"
    >
      {message}
    </p>
  );
}
