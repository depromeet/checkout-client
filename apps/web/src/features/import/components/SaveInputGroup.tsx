/**
 * 링크 · 메모 입력 묶음 — 디자인 시스템 Patterns `Save Input Group` · 가져오기 화면 시안 `IMPORT-01 바텀시트`.
 * 시트 제목 · '남은 횟수' · [링크 담기]는 시안에서 Bottom Sheet 의 머리 · 바닥이라 화면(#43)이 붙인다.
 * 버튼을 끌지는 `isSaveDisabled` 로 화면이 정한다.
 * 값은 화면이 쥔다(C-62) — 저장에 성공하면 비우고, 실패하면 그대로 둔다(PRD 4-1). 입력을 고치면 서버 오류(`error`)를 지우는 것도 화면이다.
 * 오류는 공용 입력 칸의 `aria-invalid`(빨간 테두리) · `helper`(칸 아래 빨간 글자)로 보이고, 한도를 다 쓰면 입력을 끈다(꺼진 바탕).
 * 메모 카운터는 서버처럼 앞뒤 공백을 뺀 수(`memoLength`)를 보인다. 메모 칸은 200자에서 더 입력되지 않고,
 * 200자에 닿으면 칸 아래에 알린다(시안 PROCESS-02 메모 200자 초과 — 저장 버튼은 켜 둔다).
 */
import { TextArea } from '@/components/text-area/TextArea';
import { TextField } from '@/components/text-field/TextField';
import type { ItemDailyLimit } from '@/features/import/api/import-card.schema';
import type { SaveItemInput } from '@/features/import/import-api';
import {
  isMemoAtLimit,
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
const MEMO_ERROR = `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`;

interface SaveInputGroupProps {
  value: SaveItemInput;
  onValueChange: (value: SaveItemInput) => void;
  /** 마지막 저장의 실패(`toSaveErrorKind`). 입력 칸 아래에 보일 것만 고른다, 없으면 null */
  error: SaveErrorKind | null;
  /**
   * 오늘 저장 한도 (I-4 `save` · I-1 `saveLimit`). 아직 받지 못했으면 null — 입력은 켜 둔다.
   * 한도를 넘겼는지는 서버가 저장할 때 다시 판정한다(429)
   */
  save: ItemDailyLimit | null;
  /** 링크 칸을 볼 때 — 칸에서 벗어나거나 붙여넣었을 때 부른다. 볼지 · 무엇을 보일지는 화면이 정한다 */
  onUrlCheck: () => void;
}

export function SaveInputGroup({
  value,
  onValueChange,
  error,
  save,
  onUrlCheck,
}: SaveInputGroupProps) {
  const exhausted = save !== null && saveLimitStatus(save).exhausted;
  const urlError = error === null ? undefined : URL_ERROR[error];
  const memoError =
    isMemoAtLimit(value.memo) || error === 'memoTooLong'
      ? MEMO_ERROR
      : undefined;

  return (
    <div className="flex flex-col gap-8">
      {save !== null && exhausted && (
        <p className="typo-label-1-normal-medium text-gray-500">
          {`하루에 ${save.limit}개까지 담아둘 수 있어요. 내일 다시 담아주세요.`}
        </p>
      )}
      <TextField
        aria-label="링크"
        placeholder="담아둘 링크를 붙여넣어 주세요."
        value={value.url}
        onChange={(event) =>
          onValueChange({ ...value, url: event.target.value })
        }
        onBlur={onUrlCheck}
        onPaste={onUrlCheck}
        disabled={exhausted}
        aria-invalid={urlError !== undefined}
        helper={urlError}
      />
      <TextArea
        aria-label="메모"
        placeholder="내용을 입력해주세요"
        value={value.memo}
        onChange={(event) =>
          onValueChange({ ...value, memo: event.target.value })
        }
        disabled={exhausted}
        aria-invalid={memoError !== undefined}
        helper={memoError}
        showCounter
        maxLength={MEMO_MAX_LENGTH}
        count={memoLength(value.memo)}
      />
    </div>
  );
}
