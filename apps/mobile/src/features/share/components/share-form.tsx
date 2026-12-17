import { useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { SHARE_COPY } from '@/features/share/share-messages';
import {
  isMemoAtLimit,
  MEMO_MAX_LENGTH,
  remainingSaves,
  type SaveFailure,
  type ShareState,
} from '@/features/share/utils';

type FormState = Extract<
  ShareState,
  { kind: 'ready' } | { kind: 'saving' } | { kind: 'limitReached' }
>;

interface ShareFormProps {
  state: FormState;
  onSave: (memo: string) => void;
}

const FAILURE_MESSAGE: Record<SaveFailure, string> = {
  memoTooLong: SHARE_COPY.memoAtLimit,
  unknown: SHARE_COPY.saveFailed,
};

/** 오늘 남은 횟수 — 한도를 다 쓴 상태면 0, 한도를 받지 못했으면 null(줄을 그리지 않는다) */
function remainingOf(state: FormState): number | null {
  if (state.kind === 'limitReached') return 0;
  if (state.form.saveLimit === null) return null;
  return remainingSaves(state.form.saveLimit);
}

/**
 * 링크가 채워진 담기 영역 — 웹 담기 영역(PRD 4-1, IMPORT-01)과 같은 규칙이다.
 * 메모는 선택이고 200자에서 더 입력되지 않으며, 닿으면 칸 아래에 알리고 [링크 담기]는 켜 둔다.
 * 키보드는 저절로 올리지 않는다 — 메모를 쓰지 않는 사람은 [링크 담기] 한 번으로 끝난다(임시 결정, 시안에서 정한다).
 * 저장이 실패해도 메모를 그대로 둔다(상태가 담기 영역으로 돌아와도 이 컴포넌트는 그대로 남는다).
 */
export function ShareForm({ state, onSave }: ShareFormProps) {
  const [memo, setMemo] = useState('');
  const { link, saveLimit } = state.form;
  const remaining = remainingOf(state);
  const saving = state.kind === 'saving';
  const failure = state.kind === 'ready' ? state.failure : null;

  return (
    <View style={styles.root}>
      {remaining !== null && saveLimit !== null && (
        <Text style={styles.remaining}>
          {SHARE_COPY.remaining(remaining, saveLimit.limit)}
        </Text>
      )}
      <View style={styles.linkCard}>
        <Text numberOfLines={1} style={styles.host}>
          {link.host}
        </Text>
        <Text numberOfLines={2} style={styles.link}>
          {link.link}
        </Text>
      </View>
      <View style={styles.memoField}>
        <TextInput
          accessibilityLabel={SHARE_COPY.memoLabel}
          editable={state.kind === 'ready'}
          keyboardAppearance="light"
          maxLength={MEMO_MAX_LENGTH}
          multiline
          onChangeText={setMemo}
          placeholder={SHARE_COPY.memoPlaceholder}
          placeholderTextColor={SHARE_COLORS.subText}
          style={styles.memoInput}
          value={memo}
        />
        <Text style={styles.memoCount}>
          {SHARE_COPY.memoCount(memo.length)}
        </Text>
      </View>
      {isMemoAtLimit(memo) && failure !== 'memoTooLong' && (
        <Text style={styles.error}>{SHARE_COPY.memoAtLimit}</Text>
      )}
      {failure !== null && (
        <Text accessibilityRole="alert" style={styles.error}>
          {FAILURE_MESSAGE[failure]}
        </Text>
      )}
      <ShareButton
        disabled={state.kind !== 'ready'}
        label={saving ? SHARE_COPY.saving : SHARE_COPY.save}
        leading={
          saving ? (
            <ActivityIndicator color={SHARE_COLORS.disabledText} />
          ) : null
        }
        onPress={() => onSave(memo)}
        variant="primary"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  remaining: { fontSize: 14, color: SHARE_COLORS.subText },
  linkCard: {
    gap: 4,
    padding: 16,
    borderRadius: 12,
    backgroundColor: SHARE_COLORS.surface,
  },
  host: { fontSize: 15, fontWeight: '600', color: SHARE_COLORS.text },
  link: { fontSize: 13, color: SHARE_COLORS.subText },
  memoField: {
    gap: 4,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SHARE_COLORS.border,
  },
  memoInput: {
    minHeight: 44,
    maxHeight: 120,
    fontSize: 16,
    color: SHARE_COLORS.text,
    textAlignVertical: 'top',
  },
  memoCount: {
    alignSelf: 'flex-end',
    fontSize: 13,
    color: SHARE_COLORS.subText,
  },
  error: { fontSize: 13, color: SHARE_COLORS.negative },
});
