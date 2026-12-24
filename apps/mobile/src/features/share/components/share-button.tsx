import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { designTokens } from '@checkout/shared';

import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import type { PanelOpacity } from '@/features/share/use-panel-motion';

type ShareButtonVariant = 'primary' | 'secondary';
type ShareButtonSize = 'large' | 'small';

/** 높이 36 인 작은 버튼도 누르는 영역은 44 로 넓힌다 */
const SMALL_HIT_SLOP = { top: 4, bottom: 4 };

/** 버튼 안에 그리는 것 */
export interface ShareButtonFace {
  label: string;
  /** 글자 옆에 그릴 것(저장 중 로딩 등). 없으면 null */
  leading: ReactNode;
  /** 버튼 색은 그대로 두고 글자 대신 로딩만 보인다. 누를 수 없다 */
  busy: boolean;
}

/** 버튼 배경은 두고 글자만 바꾸는 동안의 앞 글자와 두 글자의 투명도(IMPORT-07 전환 모션) */
interface ShareButtonSwap {
  from: ShareButtonFace;
  fromOpacity: PanelOpacity;
  toOpacity: PanelOpacity;
}

interface ShareButtonProps {
  variant: ShareButtonVariant;
  size: ShareButtonSize;
  label: string;
  leading: ReactNode;
  busy?: boolean;
  disabled: boolean;
  swap?: ShareButtonSwap | null;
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
  busy = false,
  disabled,
  swap = null,
  onPress,
}: ShareButtonProps) {
  const current = { key: 'current', label, leading, busy };
  const faces =
    swap === null
      ? [{ ...current, opacity: 1 }]
      : [
          { ...current, opacity: swap.toOpacity },
          { ...swap.from, key: 'from', opacity: swap.fromOpacity },
        ];

  return (
    <Pressable
      // 글자가 로딩으로 가려졌거나 두 글자가 겹쳐 있을 때만 정한다. 평소에는 안에 보이는 것을 그대로 읽는다
      accessibilityLabel={busy || swap !== null ? label : undefined}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      hitSlop={size === 'small' ? SMALL_HIT_SLOP : undefined}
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
      {faces.map((face) => (
        <Animated.View
          key={face.key}
          style={[
            styles.face,
            face.key === 'from' && styles.fromFace,
            { opacity: face.opacity },
          ]}
        >
          {face.busy ? (
            <ActivityIndicator color={designTokens.colors.white} />
          ) : (
            <>
              {face.leading}
              <Text
                allowFontScaling={SHARE_FONT_SCALING}
                style={[
                  styles.label,
                  size === 'large' ? styles.largeLabel : styles.smallLabel,
                  variant === 'primary' && styles.primaryLabel,
                  disabled && styles.disabledLabel,
                ]}
              >
                {face.label}
              </Text>
            </>
          )}
        </Animated.View>
      ))}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  face: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  fromFace: StyleSheet.absoluteFill,
  label: { flexShrink: 1, textAlign: 'center' },
  // 시안 안쪽 여백은 20 이지만 폭 360 화면에서 "동의하고 계속하기"가 두 줄이 돼 8 로 줄였다. 글자가 가운데라 넓은 화면에서는 같아 보인다.
  // 세로 여백은 글자를 키워 두 줄이 될 때만 버튼을 늘린다
  large: {
    minHeight: 56,
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 8,
    // 나란한 버튼 하나가 두 줄이 되면 옆 버튼도 같은 높이로 맞춘다
    flexGrow: 1,
  },
  small: { minHeight: 36, borderRadius: 8, paddingHorizontal: 12 },
  primary: {
    backgroundColor: designTokens.colors['primary-500'],
    backgroundImage: `radial-gradient(circle 72px at left bottom, ${designTokens.colors['primary-400']}, ${designTokens.colors['primary-500']})`,
  },
  primaryPressed: { backgroundColor: designTokens.colors['primary-600'] },
  secondary: { backgroundColor: designTokens.colors['gray-50'] },
  secondaryPressed: { backgroundColor: designTokens.colors['gray-100'] },
  disabled: { backgroundColor: designTokens.colors['gray-50'] },
  largeLabel: {
    ...designTokens.typography['body-1-normal-bold'],
    color: designTokens.colors['gray-700'],
  },
  smallLabel: {
    ...designTokens.typography['label-1-normal-bold'],
    color: designTokens.colors['gray-600'],
  },
  primaryLabel: { color: designTokens.colors.white },
  disabledLabel: { color: designTokens.colors['gray-200'] },
});
