import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { LinkPreviewCard } from '@/features/share/components/link-preview-card';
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
  type LinkPreview,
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
  /** 담을 링크와 카드에 보일 제목 — 확인 중에는 공유받은 링크, 확인 뒤에는 확인한 링크(같은 값) */
  preview: LinkPreview;
  /** 확인 중(`checking`)이면 같은 모양을 꺼 둔 채 그린다 — 확인이 끝나 칸이 생기며 카드 높이가 뛰지 않게 */
  state: FormState;
  onSave: (url: string, memo: string) => void;
  /** [취소] — 담지 않고 시트를 닫는다 */
  onCancel: () => void;
}

const LINK_ERROR: Record<LinkInputError, string> = {
  invalidUrl: SHARE_COPY.invalidUrl,
  urlTooLong: SHARE_COPY.urlTooLong,
};

/**
 * 담기 영역 — 공유받은 링크 카드 · 메모 · [취소] [담기].
 * 링크는 공유받은 그대로 담아 고칠 수 없다. 서버 기준보다 길면 카드 아래에 알리고 [담기]를 끈다.
 * 메모는 선택이고 200자에서 더 입력되지 않으며, 닿으면 칸 아래에 알리고 [담기]는 켜 둔다.
 * 서버가 링크 · 메모를 받지 않으면 그 칸 아래에 알리고, 메모를 고치면 지운다. 저장이 실패해도 메모를 그대로 둔다.
 */
export function ShareForm({
  preview,
  state,
  onSave,
  onCancel,
}: ShareFormProps) {
  const [memo, setMemo] = useState('');
  // 메모를 고친 뒤에는 그때의 저장 실패를 지운다 — 다시 실패하면 새 상태가 와서 다시 보인다
  const [editedAfter, setEditedAfter] = useState<FormState | null>(null);

  const failure =
    state.kind === 'ready' && state !== editedAfter ? state.failure : null;
  const exhausted = state.kind === 'limitReached';
  const editable = state.kind === 'ready';
  const saving = state.kind === 'saving';
  const checking = state.kind === 'checking';

  const linkCheckError = urlInputError(preview.link);
  const linkError =
    linkCheckError ??
    (failure === 'invalidUrl' || failure === 'urlTooLong' ? failure : null);
  const memoError =
    isMemoAtLimit(memo) || failure === 'memoTooLong'
      ? SHARE_COPY.memoAtLimit
      : null;
  const disabled =
    !editable ||
    isSaveDisabled(preview.link, memo, exhausted) ||
    linkCheckError !== null;

  const handleMemoChange = (next: string) => {
    setMemo(next);
    setEditedAfter(state);
  };

  return (
    <SheetBody
      footer={
        // 웹 `Cta` Double — 나란히 같은 폭, 사이 8. 버튼은 웹 `Button` Medium
        <View style={styles.actions}>
          <View style={styles.action}>
            <ShareButton
              disabled={saving}
              label={SHARE_COPY.cancel}
              leading={null}
              onPress={onCancel}
              size="medium"
              variant="secondary"
            />
          </View>
          <View style={styles.action}>
            <ShareButton
              disabled={disabled}
              label={saving ? SHARE_COPY.saving : SHARE_COPY.save}
              leading={
                saving || checking ? (
                  <ActivityIndicator
                    accessibilityLabel={
                      checking ? SHARE_COPY.checking : undefined
                    }
                    color={SHARE_COLORS.disabledText}
                  />
                ) : null
              }
              onPress={() => onSave(preview.link, memo)}
              size="medium"
              variant="primary"
            />
          </View>
        </View>
      }
    >
      <LinkPreviewCard
        disabled={exhausted}
        error={linkError === null ? null : LINK_ERROR[linkError]}
        preview={preview}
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
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  error: { ...SHARE_TYPO.caption1Regular, color: SHARE_COLORS.primary },
});
