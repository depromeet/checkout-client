import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import {
  SHARE_FONT_SCALING,
  SHARE_TYPO,
} from '@/features/share/components/share-typography';

type ShareButtonVariant = 'primary' | 'secondary';
type ShareButtonSize = 'large' | 'medium' | 'mediumRounded';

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
 * 웹 large(높이 56) · medium(높이 48) 크기를 쓴다. 안내 시안은 medium 에서 모서리만 12로 바꾼다.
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

interface ShareButtonRowProps {
  children: [ReactNode, ReactNode];
}

/** 웹 Cta Double — 왼쪽 보조 버튼과 오른쪽 기본 버튼을 같은 폭으로 둔다. */
export function ShareButtonRow({ children }: ShareButtonRowProps) {
  return (
    <View style={styles.row}>
      <View style={styles.action}>{children[0]}</View>
      <View style={styles.action}>{children[1]}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  action: { flex: 1 },
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: { minHeight: 56, borderRadius: 12, paddingHorizontal: 20, gap: 6 },
  medium: { minHeight: 48, borderRadius: 10, paddingHorizontal: 16, gap: 4 },
  rounded: { borderRadius: 12 },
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
  mediumRounded: [styles.medium, styles.rounded],
} as const satisfies Record<ShareButtonSize, unknown>;

const LABEL_STYLE = {
  large: styles.largeLabel,
  medium: styles.mediumLabel,
  mediumRounded: styles.mediumLabel,
} as const satisfies Record<ShareButtonSize, unknown>;
