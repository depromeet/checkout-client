import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';
import { SHARE_COPY } from '@/features/share/share-messages';

interface LinkFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  /** 칸 아래 빨간 안내. 없으면 null */
  error: string | null;
  /** 하루 한도를 다 써 꺼진 모양으로 입력을 막는다 */
  disabled: boolean;
  /** 저장 중처럼 모양은 그대로 두고 잠깐 입력만 막을 때 false */
  editable: boolean;
}

/**
 * 링크 칸 — 웹 담기 영역의 링크 TextField 와 같은 모양(높이 48 · 모서리 12 · 테두리 gray-150, 포커스 gray-900 · 오류 primary-400 은 1.5).
 * 공유받은 링크가 채워져 열리고, 고칠 수 있다.
 */
export function LinkField({
  value,
  onChangeText,
  error,
  disabled,
  editable,
}: LinkFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = error !== null;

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
          accessibilityLabel={SHARE_COPY.linkLabel}
          allowFontScaling={SHARE_FONT_SCALING}
          autoCapitalize="none"
          autoCorrect={false}
          editable={editable && !disabled}
          inputMode="url"
          keyboardAppearance="light"
          onBlur={() => setFocused(false)}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          placeholder={SHARE_COPY.linkPlaceholder}
          placeholderTextColor={SHARE_COLORS.placeholder}
          style={[styles.input, disabled && styles.inputDisabled]}
          textContentType="URL"
          value={value}
        />
      </View>
      {hasError && (
        <Text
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
    height: 48,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SHARE_COLORS.fieldBorder,
    backgroundColor: SHARE_COLORS.background,
  },
  boxFocused: { borderWidth: 1.5, borderColor: SHARE_COLORS.text },
  boxError: { borderWidth: 1.5, borderColor: SHARE_COLORS.fieldErrorBorder },
  boxDisabled: {
    borderColor: SHARE_COLORS.border,
    backgroundColor: SHARE_COLORS.surface,
  },
  // 한 줄 입력은 줄 높이를 주면 iOS 에서 글자가 위로 뜬다 — 크기 · 간격만 웹과 맞춘다
  input: {
    fontSize: SHARE_TYPO.body1NormalRegular.fontSize,
    letterSpacing: SHARE_TYPO.body1NormalRegular.letterSpacing,
    color: SHARE_COLORS.text,
    padding: 0,
  },
  inputDisabled: { color: SHARE_COLORS.placeholder },
  error: { ...SHARE_TYPO.caption1Regular, color: SHARE_COLORS.primary },
});
