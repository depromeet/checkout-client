/**
 * 링크 · 메모 입력 묶음 — 디자인 시스템 Patterns `Save Input Group` · 가져오기 화면 시안 `IMPORT-01 바텀시트`.
 * 시트 제목 · '남은 횟수' · [링크 담기]는 시안에서 Bottom Sheet 의 머리 · 바닥이라 화면(#43)이 붙인다.
 * 버튼을 끌지는 `isSaveDisabled` 로 화면이 정한다.
 * 값은 화면이 쥔다(C-62) — 저장에 성공하면 비우고, 실패하면 그대로 둔다(PRD 4-1). 입력을 고치면 서버 오류(`error`)를 지우는 것도 화면이다.
 * 오류는 공용 입력 칸의 `aria-invalid`(빨간 테두리) · `helper`(칸 아래 빨간 글자)로 보이고, 한도를 다 쓰면 입력을 끈다(꺼진 바탕).
 * 메모 칸은 200자에서 더 입력되지 않고, 200자에 닿으면 칸 아래에 알린다(시안 PROCESS-02 메모 200자 초과 — 저장 버튼은 켜 둔다).
 * 카운터는 막는 기준과 같게 입력 그대로의 길이를 보인다 — 공백까지 200자에서 막혀 서버 기준(앞뒤 공백을 뺀 200)을 넘을 수 없다.
 * 외부 AI 전송 동의를 철회한 동안은 두 칸을 시안 `IMPORT-04 · 정리 목록 - 동의 철회`(2912:18565)의 State=Disabled 모양으로 두고 입력을 막는다.
 * `disabled` 가 아닌 `aria-disabled` + `readOnly` 다 — `disabled` 칸은 브라우저가 클릭을 보내지 않는데, 막은 것을 누르면 안내 창을 띄워야 한다(PRD COMMON-03).
 * 누르면 칸에서 포커스를 빼고 알린다 — 창을 닫으면 브라우저가 열 때 포커스가 있던 곳으로 돌려보내 꺼진 칸에 포커스가 남는다.
 * 키보드로 들어온 칸에서 글자 · Enter 를 눌러도 같다(`isTypingKey`) — 들어오기만 해서는 알리지 않는다.
 */
import type { KeyboardEvent, MouseEvent } from 'react';

import { TextArea } from '@/components/text-area/TextArea';
import { TextField } from '@/components/text-field/TextField';
import { isTypingKey } from '@/components/text-field/utils';
import type { SaveItemInput } from '@/features/import/import-api';
import {
  isMemoAtLimit,
  MEMO_MAX_LENGTH,
  type SaveErrorKind,
  saveLimitStatus,
} from '@/features/import/utils';
import type { ItemDailyLimit } from '@/lib/api/import-card.schema';

// 가져오기 화면 시안(IMPORT-01 바텀시트 · 입력 오류) 문구
const URL_ERROR: Partial<Record<SaveErrorKind, string>> = {
  invalidUrl: '링크 주소가 맞는지 확인해 주세요.',
  urlTooLong: '링크가 너무 길어요. 주소를 다시 확인해 주세요.',
};
const MEMO_ERROR = `메모는 ${MEMO_MAX_LENGTH}자까지 입력할 수 있어요.`;

interface SaveInputGroupProps {
  /** 메모 칸 안내 문구 — 시안이 화면마다 다르다 */
  memoPlaceholder: string;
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
  /** 외부 AI 전송 동의를 철회했나 — 두 칸을 꺼진 모양으로 두고 입력을 막는다 */
  consentWithdrawn: boolean;
  /** 철회 중에 칸을 눌렀을 때 — 쓰는 화면이 안내 창을 띄운다 */
  onConsentRequired: () => void;
}

export function SaveInputGroup({
  memoPlaceholder,
  value,
  onValueChange,
  error,
  save,
  onUrlCheck,
  consentWithdrawn,
  onConsentRequired,
}: SaveInputGroupProps) {
  const exhausted = save !== null && saveLimitStatus(save).exhausted;
  const urlError = error === null ? undefined : URL_ERROR[error];
  const memoError =
    isMemoAtLimit(value.memo) || error === 'memoTooLong'
      ? MEMO_ERROR
      : undefined;

  const handleBlockedClick = (
    event: MouseEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    event.currentTarget.blur();
    onConsentRequired();
  };
  // 키보드로 들어와 쓰려고 하면 누를 때와 같이 알린다
  const handleBlockedKeyDown = (
    event: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (!isTypingKey(event)) return;
    event.currentTarget.blur();
    onConsentRequired();
  };
  const blocked = {
    readOnly: consentWithdrawn,
    'aria-disabled': consentWithdrawn,
    onClick: consentWithdrawn ? handleBlockedClick : undefined,
    onKeyDown: consentWithdrawn ? handleBlockedKeyDown : undefined,
  };

  return (
    <div className="flex flex-col gap-8">
      {/* 한도를 다 쓰면 두 칸과 버튼만 끈다 — 안내 줄은 시안(2782:17243)에 없어 두지 않는다(#226, PRD 4-1 12/11 확정 — 배너 없이 끈다) */}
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
        {...blocked}
        aria-invalid={urlError !== undefined}
        helper={urlError}
      />
      <TextArea
        aria-label="메모"
        placeholder={memoPlaceholder}
        value={value.memo}
        onChange={(event) =>
          onValueChange({ ...value, memo: event.target.value })
        }
        disabled={exhausted}
        {...blocked}
        aria-invalid={memoError !== undefined}
        helper={memoError}
        showCounter
        maxLength={MEMO_MAX_LENGTH}
      />
    </div>
  );
}
