import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { LinkPreviewCard } from '@/features/share/components/link-preview-card';
import { MemoField } from '@/features/share/components/memo-field';
import { RemainingLabel } from '@/features/share/components/remaining-label';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SheetBody } from '@/features/share/components/sheet-body';
import { SheetHeader } from '@/features/share/components/sheet-header';
import { SHARE_COPY } from '@/features/share/share-messages';
import {
  isMemoAtLimit,
  isRetryableSaveFailure,
  type LinkInputError,
  type LinkPreview,
  remainingSaves,
  type ShareSheetState,
  urlInputError,
} from '@/features/share/utils';

interface ShareFormProps {
  /** 담을 링크와 카드에 보일 제목 — 확인 중에는 공유받은 링크, 확인 뒤에는 확인한 링크(같은 값) */
  preview: LinkPreview;
  /** 확인 중(`checking`)이면 같은 모양을 꺼 둔 채 그린다 — 확인이 끝나 칸이 생기며 카드 높이가 뛰지 않게 */
  state: ShareSheetState;
  memo: string;
  onChangeMemo: (memo: string) => void;
}

const LINK_ERROR: Record<LinkInputError, string> = {
  invalidUrl: SHARE_COPY.invalidUrl,
  urlTooLong: SHARE_COPY.urlTooLong,
};

function remainingOf(state: ShareSheetState): number | null {
  if (state.kind === 'limitReached') return 0;
  if (state.kind === 'checking' || state.form.saveLimit === null) return null;
  return remainingSaves(state.form.saveLimit);
}

/**
 * 담기 화면 — 제목 · 남은 개수, 공유받은 링크 카드, 메모. 버튼은 `SharePanels` 가 그린다.
 * 링크는 공유받은 그대로 담아 고칠 수 없다. 서버 기준보다 길면 카드 아래에 알린다.
 * 메모는 선택이고 200자에서 더 입력되지 않으며, 닿으면 칸 아래에 알린다.
 * 서버가 링크 · 메모를 받지 않으면 그 칸 아래에 알리고, 메모를 고치면 지운다. 저장이 실패해도 메모를 그대로 둔다.
 */
export function ShareForm({
  preview,
  state,
  memo,
  onChangeMemo,
}: ShareFormProps) {
  // 메모를 고치면 칸 아래의 입력 오류만 지운다. 저장 실패 안내와 [다시 담기]는 재시도까지 유지한다.
  const [editedAfter, setEditedAfter] = useState<ShareSheetState | null>(null);

  const failure =
    state.kind === 'ready' && state !== editedAfter ? state.failure : null;
  const exhausted = state.kind === 'limitReached';
  const remaining = remainingOf(state);

  const linkError =
    urlInputError(preview.link) ??
    (failure === 'invalidUrl' || failure === 'urlTooLong' ? failure : null);
  const memoError =
    isMemoAtLimit(memo) || failure === 'memoTooLong'
      ? SHARE_COPY.memoAtLimit
      : null;

  const handleChangeMemo = (next: string) => {
    onChangeMemo(next);
    setEditedAfter(state);
  };

  return (
    <>
      <SheetHeader
        title={SHARE_COPY.title}
        trailing={
          remaining === null ? null : <RemainingLabel remaining={remaining} />
        }
      >
        {isRetryableSaveFailure(state) && (
          <Text
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            allowFontScaling={SHARE_FONT_SCALING}
            style={styles.saveFailure}
          >
            {SHARE_COPY.saveFailed}
          </Text>
        )}
      </SheetHeader>
      <SheetBody>
        <LinkPreviewCard
          disabled={exhausted}
          error={linkError === null ? null : LINK_ERROR[linkError]}
          preview={preview}
        />
        <MemoField
          disabled={exhausted}
          editable={state.kind === 'ready'}
          error={memoError}
          onChangeText={handleChangeMemo}
          value={memo}
        />
      </SheetBody>
    </>
  );
}

const styles = StyleSheet.create({
  saveFailure: {
    ...SHARE_TYPO.body2NormalRegular,
    color: SHARE_COLORS.primary,
  },
});
