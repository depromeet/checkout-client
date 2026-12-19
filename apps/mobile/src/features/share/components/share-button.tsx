import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';

type ShareButtonVariant = 'primary' | 'secondary';
type ShareButtonSize = 'large' | 'medium';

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
 * 크기도 웹과 같다: large(높이 56 · 모서리 12 · 좌우 20) · medium(높이 48 · 모서리 10 · 좌우 16).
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
        SIZE_STYLE[size],
        variant === 'primary' && styles.primary,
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
          LABEL_STYLE[size],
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
  large: { minHeight: 56, borderRadius: 12, paddingHorizontal: 20, gap: 6 },
  medium: { minHeight: 48, borderRadius: 10, paddingHorizontal: 16, gap: 4 },
  primary: { backgroundColor: SHARE_COLORS.primary },
  primaryPressed: { backgroundColor: SHARE_COLORS.primaryPressed },
  secondary: { backgroundColor: SHARE_COLORS.secondary },
  secondaryPressed: { backgroundColor: SHARE_COLORS.secondaryPressed },
  disabled: { backgroundColor: SHARE_COLORS.disabledBackground },
  largeLabel: { ...SHARE_TYPO.body1NormalBold, color: SHARE_COLORS.text },
  mediumLabel: { ...SHARE_TYPO.body2NormalBold, color: SHARE_COLORS.text },
  primaryLabel: { color: SHARE_COLORS.background },
  disabledLabel: { color: SHARE_COLORS.disabledText },
});

const SIZE_STYLE = {
  large: styles.large,
  medium: styles.medium,
} as const satisfies Record<ShareButtonSize, unknown>;

const LABEL_STYLE = {
  large: styles.largeLabel,
  medium: styles.mediumLabel,
} as const satisfies Record<ShareButtonSize, unknown>;
