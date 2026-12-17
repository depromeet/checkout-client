import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';

type ShareButtonVariant = 'primary' | 'secondary';

interface ShareButtonProps {
  variant: ShareButtonVariant;
  /** 버튼 글자. 저장 중 표시처럼 글자 옆에 그릴 것이 있으면 `leading` */
  label: string;
  leading: ReactNode;
  disabled: boolean;
  onPress: () => void;
}

/** 공유 시트 임시 버튼 — 웹 Button primary · secondary 색을 따른다. 시안이 나오면 바꾼다 */
export function ShareButton({
  variant,
  label,
  leading,
  disabled,
  onPress,
}: ShareButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'primary' && pressed && styles.primaryPressed,
        variant === 'secondary' && styles.secondary,
        disabled && styles.disabled,
      ]}
    >
      {leading}
      <Text
        style={[
          styles.label,
          variant === 'primary' && styles.primaryLabel,
          disabled && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primary: { backgroundColor: SHARE_COLORS.primary },
  primaryPressed: { backgroundColor: SHARE_COLORS.primaryPressed },
  secondary: { backgroundColor: SHARE_COLORS.surface },
  disabled: { backgroundColor: SHARE_COLORS.disabledBackground },
  label: { fontSize: 16, fontWeight: '600', color: SHARE_COLORS.text },
  primaryLabel: { color: SHARE_COLORS.background },
  disabledLabel: { color: SHARE_COLORS.disabledText },
});
