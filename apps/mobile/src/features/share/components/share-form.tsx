import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { LinkField } from '@/features/share/components/link-field';
import { MemoField } from '@/features/share/components/memo-field';
import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SheetBody } from '@/features/share/components/sheet-body';
import { SHARE_COPY } from '@/features/share/share-messages';
import {
  isMemoAtLimit,
  isSaveDisabled,
  type LinkInputError,
  type ShareState,
  urlInputError,
} from '@/features/share/utils';

type FormState = Extract<
  ShareState,
  | { kind: 'checking' }
  | { kind: 'ready' }
  | { kind: 'saving' }
  | { kind: 'limitReached' }
>;

interface ShareFormProps {
  /** 링크 칸에 처음 채울 값 — 확인 중에는 공유받은 링크, 확인 뒤에는 확인한 링크(같은 값) */
  initialLink: string;
  /** 확인 중(`checking`)이면 같은 모양을 꺼 둔 채 그린다 — 확인이 끝나 칸이 생기며 카드 높이가 뛰지 않게 */
  state: FormState;
  onSave: (url: string, memo: string) => void;
}

const LINK_ERROR: Record<LinkInputError, string> = {
  invalidUrl: SHARE_COPY.invalidUrl,
  urlTooLong: SHARE_COPY.urlTooLong,
};

/**
 * 링크가 채워진 담기 영역 — 웹 담기 영역(PRD 4-1, IMPORT-01 · CHAT-05)과 같은 입력 묶음 · [링크 담기]다.
 * 링크 칸은 공유받은 링크로 채워 열고 고칠 수 있다. 채워진 채로 열리니 붙여넣은 것으로 보고, 고칠 때마다 형식을 다시 본다(웹은 붙여넣은 뒤부터).
 * 메모는 선택이고 200자에서 더 입력되지 않으며, 닿으면 칸 아래에 알리고 [링크 담기]는 켜 둔다.
 * 서버가 링크 · 메모를 받지 않으면 그 칸 아래에 알리고, 칸을 고치면 지운다. 저장이 실패해도 입력을 그대로 둔다.
 */
export function ShareForm({ initialLink, state, onSave }: ShareFormProps) {
  const [url, setUrl] = useState(initialLink);
  const [memo, setMemo] = useState('');
  // 칸을 고친 뒤에는 그때의 저장 실패를 지운다 — 다시 실패하면 새 상태가 와서 다시 보인다
  const [editedAfter, setEditedAfter] = useState<FormState | null>(null);

  const failure =
    state.kind === 'ready' && state !== editedAfter ? state.failure : null;
  const exhausted = state.kind === 'limitReached';
  const editable = state.kind === 'ready';
  const saving = state.kind === 'saving';
  const checking = state.kind === 'checking';

  const typedLinkError = urlInputError(url);
  const linkError =
    typedLinkError ??
    (failure === 'invalidUrl' || failure === 'urlTooLong' ? failure : null);
  const memoError =
    isMemoAtLimit(memo) || failure === 'memoTooLong'
      ? SHARE_COPY.memoAtLimit
      : null;
  const disabled =
    !editable ||
    isSaveDisabled(url, memo, exhausted) ||
    typedLinkError !== null;

  const handleUrlChange = (next: string) => {
    setUrl(next);
    setEditedAfter(state);
  };
  const handleMemoChange = (next: string) => {
    setMemo(next);
    setEditedAfter(state);
  };

  return (
    <SheetBody
      footer={
        <ShareButton
          disabled={disabled}
          label={saving ? SHARE_COPY.saving : SHARE_COPY.save}
          leading={
            saving || checking ? (
              <ActivityIndicator
                accessibilityLabel={checking ? SHARE_COPY.checking : undefined}
                color={SHARE_COLORS.disabledText}
              />
            ) : null
          }
          onPress={() => onSave(url, memo)}
          variant="primary"
        />
      }
    >
      <LinkField
        disabled={exhausted}
        editable={editable}
        error={linkError === null ? null : LINK_ERROR[linkError]}
        onChangeText={handleUrlChange}
        value={url}
      />
      <MemoField
        disabled={exhausted}
        editable={editable}
        error={memoError}
        onChangeText={handleMemoChange}
        value={memo}
      />
      {failure === 'unknown' && (
        <Text
          accessibilityRole="alert"
          allowFontScaling={SHARE_FONT_SCALING}
          style={styles.error}
        >
          {SHARE_COPY.saveFailed}
        </Text>
      )}
    </SheetBody>
  );
}

const styles = StyleSheet.create({
  error: { ...SHARE_TYPO.caption1Regular, color: SHARE_COLORS.primary },
});
