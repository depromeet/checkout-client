import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  type LayoutChangeEvent,
} from 'react-native';

import type { SharePanel } from '@/features/share/utils';

// 디자인 모션 가이드(CheckOut · IMPORT-07, 12/22) — 시트를 닫지 않고 내용만 바꾼다.
// 높이는 0~220ms, 앞 내용은 0~92ms 에 사라지고 다음 내용은 92~220ms 에 나타난다.
const SWITCH_MS = 220;
const FADE_OUT_END = 92 / SWITCH_MS;
const HEIGHT_EASING = Easing.bezier(0.22, 0.61, 0.36, 1);
/** CSS `ease-out` */
const FADE_EASING = Easing.bezier(0, 0, 0.58, 1);

export type PanelOpacity = number | Animated.AnimatedInterpolation<number>;

interface PanelSwitch {
  from: SharePanel;
  /** 바꿀 때마다 새로 만든다 — 끝난 값을 되돌리다 앞 내용이 한 프레임 비치지 않게 */
  progress: Animated.Value;
}

/** 시스템의 동작 줄이기 설정. 켜져 있으면 전환을 바로 끝낸다 */
function useReduceMotion(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (active) setEnabled(value);
    });
    const subscription = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      setEnabled,
    );
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  return enabled;
}

/**
 * 시트 내용을 바꾸는 모션. 두 내용을 같은 자리에 겹쳐 두고 실제 높이를 재서 잇는다 — 높이는 줄바꿈 · 글자 크기에 따라 달라진다.
 * - `height`: 바꾸는 동안의 내용 높이. 멈춰 있으면 null — 메모를 쓰면 늘어나도록 높이를 정하지 않는다
 * - `opacityOf(panel)`: 내용과 버튼 글자에 함께 준다
 * - `measure(panel)`: 각 내용의 `onLayout` 에 준다
 */
export function usePanelMotion(panel: SharePanel) {
  const reduceMotion = useReduceMotion();
  const [heights, setHeights] = useState<Record<SharePanel, number>>({
    form: 0,
    consent: 0,
  });
  const [shown, setShown] = useState(panel);
  const [current, setCurrent] = useState<PanelSwitch | null>(null);

  if (shown !== panel) {
    setShown(panel);
    setCurrent(
      reduceMotion ? null : { from: shown, progress: new Animated.Value(0) },
    );
  }

  useEffect(() => {
    if (current === null) return;
    // 높이는 네이티브 드라이버로 움직일 수 없다. 투명도와 어긋나지 않게 값 하나로 같이 움직인다.
    const animation = Animated.timing(current.progress, {
      toValue: 1,
      duration: SWITCH_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) setCurrent(null);
    });
    return () => animation.stop();
  }, [current]);

  const opacityOf = (target: SharePanel): PanelOpacity => {
    if (current === null) return target === panel ? 1 : 0;
    return current.progress.interpolate(
      target === panel
        ? {
            inputRange: [FADE_OUT_END, 1],
            outputRange: [0, 1],
            easing: FADE_EASING,
            extrapolate: 'clamp',
          }
        : {
            inputRange: [0, FADE_OUT_END],
            outputRange: [1, 0],
            easing: FADE_EASING,
            extrapolate: 'clamp',
          },
    );
  };

  return {
    from: current === null ? null : current.from,
    height:
      current === null
        ? null
        : current.progress.interpolate({
            inputRange: [0, 1],
            outputRange: [heights[current.from], heights[panel]],
            easing: HEIGHT_EASING,
          }),
    opacityOf,
    measure: (target: SharePanel) => (event: LayoutChangeEvent) => {
      const { height } = event.nativeEvent.layout;
      setHeights((previous) =>
        previous[target] === height
          ? previous
          : { ...previous, [target]: height },
      );
    },
  };
}
