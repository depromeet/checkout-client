import { useEffect, useRef } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  useAnimatedValue,
  View,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { designTokens } from '@checkout/shared';

import { ShareButton } from '@/features/share/components/share-button';
import { SHARE_FONT_SCALING } from '@/features/share/components/share-font-scaling';
import { close } from '@/features/share/share-host';
import { SHARE_COPY } from '@/features/share/share-messages';
import { useBackPress } from '@/features/share/use-back-press';
import {
  type ShareToastKind,
  shareToastDuration,
} from '@/features/share/utils';

// 웹 CollectionFloatingToast의 등장 · 퇴장 모션.
const ENTER_MS = 220;
const EXIT_MS = 160;
/** 시트가 내려간 뒤에는 화면 아래 고정 요소가 없다 — 안전 영역 위 16(COMMON-06) */
const TOAST_BOTTOM_GAP = 16;

interface ShareToastProps {
  kind: ShareToastKind;
  onView: () => void;
}

export function ShareToast({ kind, onView }: ShareToastProps) {
  const { bottom } = useSafeAreaInsets();
  const progress = useAnimatedValue(0);
  const finished = useRef(false);
  const message = SHARE_COPY[kind];

  // 앱 이동 뒤에 타이머가 닫기를 부르면 안드로이드에서는 방금 연 앱이 닫힌다.
  const finish = (action: () => void) => {
    if (finished.current) return;
    finished.current = true;
    action();
  };

  useEffect(() => {
    const motion = Animated.timing(progress, {
      toValue: 1,
      duration: ENTER_MS,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    motion.start();
    AccessibilityInfo.announceForAccessibility(message);

    // 화면 읽기 사용자는 본문을 누르거나 문지르기(escape)로 직접 닫을 수 있다.
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function scheduleClose() {
      const timeout = shareToastDuration(
        kind,
        await AccessibilityInfo.isScreenReaderEnabled(),
      );
      if (!active || timeout === null) return;
      const duration =
        await AccessibilityInfo.getRecommendedTimeoutMillis(timeout);
      if (!active) return;
      timer = setTimeout(() => {
        if (finished.current) return;
        Animated.timing(progress, {
          toValue: 0,
          duration: EXIT_MS,
          easing: Easing.in(Easing.quad),
          useNativeDriver: true,
        }).start(({ finished: ended }) => {
          if (active && ended) finish(close);
        });
      }, duration);
    }
    void scheduleClose();
    return () => {
      active = false;
      clearTimeout(timer);
      motion.stop();
    };
  }, [kind, message, progress]);

  const dismiss = () => finish(close);
  useBackPress(dismiss);

  return (
    <>
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={dismiss}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        onAccessibilityEscape={dismiss}
        style={[
          styles.toast,
          {
            bottom: bottom + TOAST_BOTTOM_GAP,
            opacity: progress,
            transform: [
              {
                translateY: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [12, 0],
                }),
              },
            ],
          },
        ]}
      >
        <Pressable
          accessibilityLabel={`${message} ${SHARE_COPY.close}`}
          accessibilityRole="button"
          onPress={dismiss}
          style={styles.message}
        >
          <View
            style={[
              styles.icon,
              kind === 'saved' ? styles.positive : styles.warning,
            ]}
          >
            {kind === 'saved' ? (
              <View style={styles.check} />
            ) : (
              <>
                <View style={styles.line} />
                <View style={styles.dot} />
              </>
            )}
          </View>
          <Text allowFontScaling={SHARE_FONT_SCALING} style={styles.text}>
            {message}
          </Text>
        </Pressable>
        {kind === 'duplicate' && (
          <ShareButton
            disabled={false}
            label={SHARE_COPY.view}
            leading={null}
            onPress={() => finish(onView)}
            size="small"
            variant="secondary"
          />
        )}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 16,
    paddingRight: 12,
    borderRadius: 16,
    // ⚠️ C-56 예외: 토스트 바탕(흰 84%) — 토큰에 없어 시안 값 그대로 쓴다
    backgroundColor: 'rgba(255, 255, 255, 0.84)',
    boxShadow: designTokens.shadow['normal-medium'],
  },
  message: {
    flex: 1,
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 16,
  },
  text: {
    flex: 1,
    ...designTokens.typography['body-2-normal-medium'],
    color: designTokens.colors['gray-700'],
  },
  // ⚠️ C-56 예외: 아이콘 그림 값 — 앱에 SVG 라이브러리가 없어 20 칸 안의 원 18 · 체크 · 느낌표를 뷰로 그린다
  icon: {
    width: 18,
    height: 18,
    marginHorizontal: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  positive: {
    backgroundColor: designTokens.colors['foreground-positive-primary'],
  },
  warning: { backgroundColor: designTokens.colors['primary-500'], gap: 2 },
  check: {
    width: 5,
    height: 9,
    marginBottom: 2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: designTokens.colors.white,
    transform: [{ rotate: '45deg' }],
  },
  line: {
    width: 2,
    height: 5,
    borderRadius: 1,
    backgroundColor: designTokens.colors.white,
  },
  dot: {
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: designTokens.colors.white,
  },
});
