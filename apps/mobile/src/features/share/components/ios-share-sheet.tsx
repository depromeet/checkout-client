import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';

import type { InitialProps } from 'expo-share-extension';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareSheet } from '@/features/share/components/share-sheet';
import { close } from '@/features/share/share-host';

/** 닫을 때 카드가 내려가는 시간 — 12/19 실기기 녹화에서 Picknic 카드가 약 0.2초에 내려갔다. 임시 값, 시안에서 정한다 */
const CLOSE_SLIDE_MS = 200;

/**
 * iOS 공유 시트 — 시스템 시트 배경을 투명하게 하고(`plugins/with-share-extension-clear-sheet`), 아래 카드를 여기서 그린다.
 * iOS 는 공유 확장을 화면 높이의 시트로 띄우고 높이를 바꿀 수 없어서(12/19 실험), 시트는 투명한 틀로만 쓰고 카드를 내용 높이로 그린다.
 * 카드 안은 안드로이드와 같은 `ShareSheet` 다.
 */
export function IosShareSheet(props: InitialProps) {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SheetFrame {...props} />
    </SafeAreaProvider>
  );
}

function SheetFrame(props: InitialProps) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboard();
  // 확장 화면은 화면 아래 끝까지 닿아 키보드 높이만큼 가려진다. 카드 아래 안전 영역 몫은 키보드 뒤로 들어가도 된다
  const lift = Math.max(keyboard.height - insets.bottom, 0);
  // 키보드가 떴는데 높이가 0 이면(12/19 시뮬레이터 iOS 27.3. 실기기 iOS 27.2.1 은 높이가 온다) 카드를 위로 올려 입력 칸을 가리지 않게 한다
  const unknownKeyboard = keyboard.shown && keyboard.height === 0;
  const { slide, onCardLayout, dismiss } = useSlideDownClose(lift);

  return (
    <View
      style={[
        styles.backdrop,
        unknownKeyboard && styles.backdropTop,
        { paddingBottom: lift },
      ]}
    >
      {/* 카드 바깥을 누르면 닫는다. 화면 읽기에서는 숨긴다 — 화면 읽기는 문지르기(escape)로 닫는다(`ShareSheet`) */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={dismiss}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        onLayout={onCardLayout}
        style={[styles.sheet, { transform: [{ translateY: slide }] }]}
      >
        <ShareSheet {...props} onClose={dismiss} />
      </Animated.View>
    </View>
  );
}

/**
 * 카드를 화면 아래로 내린 뒤 닫는다. 바로 닫으면 카드가 한 번에 사라지고, iOS 닫힘 애니메이션이 화면 높이의 시트를
 * 그려 내려서 시트가 불쑥 올라왔다 내려가는 것처럼 보인다(12/19 실기기 · 시뮬레이터 녹화). 그 시트는 막지 못해서,
 * Picknic 처럼 카드를 먼저 내려 덜 보이게 한다.
 * @param lift 카드 아래 여백(키보드 몫) — 이만큼 더 내려야 화면 밖으로 나간다
 */
function useSlideDownClose(lift: number) {
  const [slide] = useState(() => new Animated.Value(0));
  const cardHeight = useRef(0);
  const closing = useRef(false);

  const onCardLayout = (event: LayoutChangeEvent) => {
    cardHeight.current = event.nativeEvent.layout.height;
  };

  // 여러 번 불려도(버튼 연타 · 저절로 닫힘과 겹침) 한 번만 닫는다
  const dismiss = () => {
    if (closing.current) return;
    closing.current = true;
    Keyboard.dismiss();
    Animated.timing(slide, {
      toValue: cardHeight.current + lift,
      duration: CLOSE_SLIDE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => close());
  };

  return { slide, onCardLayout, dismiss };
}

interface KeyboardState {
  shown: boolean;
  /** 키보드 높이(pt). 공유 확장에서는 0 으로 올 때가 있다 */
  height: number;
}

const HIDDEN_KEYBOARD: KeyboardState = { shown: false, height: 0 };

/**
 * 키보드가 떠 있나 · 높이. 위치(screenY)는 쓰지 않는다 — 확장 화면이 화면 맨 위가 아니라 시트 자리(59pt 아래)에서 시작해서,
 * KeyboardAvoidingView 처럼 위치로 겹침을 재면 그만큼 덜 올린다(12/19 실기기).
 */
function useKeyboard(): KeyboardState {
  const [state, setState] = useState(HIDDEN_KEYBOARD);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', (event) =>
      setState({ shown: true, height: event.endCoordinates.height }),
    );
    const hide = Keyboard.addListener('keyboardWillHide', () =>
      setState(HIDDEN_KEYBOARD),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return state;
}

const styles = StyleSheet.create({
  // 딤은 그리지 않는다 — iOS 가 시트 뒤를 이미 어둡게 덮는다. 여기서 또 칠하면 시트와 함께 밀려 올라오고 시트 윗변에 경계가 생긴다(12/19 시뮬레이터)
  backdrop: { flex: 1, justifyContent: 'flex-end' },
  backdropTop: { justifyContent: 'flex-start' },
  // 웹 담기 시트처럼 위 두 모서리만 둥글게(radius 12), 아래는 화면 끝까지
  sheet: {
    flexShrink: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: SHARE_COLORS.background,
  },
});
