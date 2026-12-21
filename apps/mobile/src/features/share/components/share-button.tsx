import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';

type ShareButtonVariant = 'primary' | 'secondary';
type ShareButtonSize = 'large' | 'small';

interface ShareButtonProps {
  variant: ShareButtonVariant;
  size: ShareButtonSize;
  /** 버튼 글자. 저장 중 표시처럼 글자 옆에 그릴 것이 있으면 `leading` */
  label: string;
  leading: ReactNode;
  disabled: boolean;
  onPress: () => void;
}

/**
 * 공유 시트 버튼 — 웹 `Button` 의 primary · secondary 와 같은 모양이다.
 * 시트는 Large(56), 토스트는 Small(36)을 쓰고 모서리와 글자 색은 공유 시트 시안을 따른다.
 */
export function ShareButton({
  variant,
  size,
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
        styles[size],
        variant === 'primary' && !disabled && !pressed && styles.primary,
        variant === 'primary' && pressed && styles.primaryPressed,
        variant === 'secondary' && styles.secondary,
        variant === 'secondary' && pressed && styles.secondaryPressed,
        disabled && styles.disabled,
      ]}
    >
      {leading}
      <Text
        allowFontScaling={SHARE_FONT_SCALING}
        style={[
          size === 'large' ? styles.largeLabel : styles.smallLabel,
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { minHeight: 56, borderRadius: 16, paddingHorizontal: 20, gap: 6 },
  small: { minHeight: 36, borderRadius: 8, paddingHorizontal: 12 },
  primary: {
    backgroundColor: SHARE_COLORS.primary,
    backgroundImage: `radial-gradient(circle 72px at left bottom, ${SHARE_COLORS.primaryHighlight}, ${SHARE_COLORS.primary})`,
  },
  primaryPressed: { backgroundColor: SHARE_COLORS.primaryPressed },
  secondary: { backgroundColor: SHARE_COLORS.secondary },
  secondaryPressed: { backgroundColor: SHARE_COLORS.secondaryPressed },
  disabled: { backgroundColor: SHARE_COLORS.disabledBackground },
  largeLabel: {
    ...SHARE_TYPO.body1NormalBold,
    color: SHARE_COLORS.secondaryText,
  },
  smallLabel: {
    ...SHARE_TYPO.label1NormalBold,
    color: SHARE_COLORS.toastAction,
  },
  primaryLabel: { color: SHARE_COLORS.background },
  disabledLabel: { color: SHARE_COLORS.disabledText },
});
