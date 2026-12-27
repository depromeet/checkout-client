import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { SHARE_COPY } from '@/features/share/share-messages';
import { useAnnounceOnIos } from '@/features/share/use-announce-on-ios';
import { MEMO_MAX_LENGTH } from '@/features/share/utils';

interface MemoFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  /** 칸 아래 빨간 안내. 없으면 null */
  error: string | null;
  /** 확인 중이거나 하루 한도를 다 써 꺼진 모양으로 입력을 막는다 */
  disabled: boolean;
  /** 저장 중처럼 모양은 그대로 두고 잠깐 입력만 막을 때 false */
  editable: boolean;
}

/**
 * 메모 칸 — 웹 담기 영역의 메모 TextArea 와 같은 모양(모서리 12 · 안쪽 16/12, 칸 안 왼쪽 아래 글자 수, 칸 아래 안내).
 * 200자에서 더 입력되지 않고, 쓰는 만큼 칸이 늘어난다. 키보드는 저절로 올리지 않는다 — 메모를 쓰지 않으면 [담기] 한 번으로 끝난다.
 */
export function MemoField({
  value,
  onChangeText,
  error,
  disabled,
  editable,
}: MemoFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = error !== null;
  useAnnounceOnIos(error);

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.box,
          focused && !hasError && styles.boxFocused,
          hasError && styles.boxError,
          disabled && styles.boxDisabled,
        ]}
      >
        <TextInput
          aria-label={SHARE_COPY.memoLabel}
          allowFontScaling={SHARE_FONT_SCALING}
          editable={editable && !disabled}
          keyboardAppearance="light"
          maxLength={MEMO_MAX_LENGTH}
          multiline
          onBlur={() => setFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          placeholder={SHARE_COPY.memoPlaceholder}
          placeholderTextColor={designTokens.colors['gray-300']}
          scrollEnabled={false}
          style={[styles.input, disabled && styles.inputDisabled]}
          value={value}
        />
        <Text
          allowFontScaling={SHARE_FONT_SCALING}
          style={[styles.count, disabled && styles.countDisabled]}
        >
          {SHARE_COPY.memoCount(value.length)}
        </Text>
      </View>
      {hasError && (
        <Text
          // aria-live 로 바꾸지 않는다 — RN 0.88 의 Text 는 aria-live 를 넘기지 않고 네이티브는 accessibilityLiveRegion 만 읽어, 바꾸면 TalkBack 이 이 글을 읽지 않는다(M-12)
          accessibilityLiveRegion="polite"
          allowFontScaling={SHARE_FONT_SCALING}
          style={styles.error}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 8 },
  box: {
    minHeight: 80,
    gap: 8,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: designTokens.borderWidth['field-border'],
    borderColor: designTokens.colors['gray-100'],
    backgroundColor: designTokens.colors.white,
  },
  boxFocused: {
    borderWidth: designTokens.borderWidth['field-border-focus'],
    borderColor: designTokens.colors['gray-900'],
  },
  boxError: {
    borderWidth: designTokens.borderWidth['field-border-focus'],
    borderColor: designTokens.colors['primary-400'],
  },
  boxDisabled: {
    backgroundColor: designTokens.colors['gray-0'],
  },
  input: {
    ...designTokens.typography['body-1-normal-regular'],
    minHeight: designTokens.typography['body-1-normal-regular'].lineHeight,
    color: designTokens.colors['gray-900'],
    padding: 0,
    textAlignVertical: 'top',
  },
  inputDisabled: { color: designTokens.colors['gray-300'] },
  count: {
    ...designTokens.typography['caption-1-regular'],
    color: designTokens.colors['gray-300'],
  },
  countDisabled: { color: designTokens.colors['gray-200'] },
  error: {
    ...designTokens.typography['caption-1-regular'],
    color: designTokens.colors['primary-500'],
  },
});
