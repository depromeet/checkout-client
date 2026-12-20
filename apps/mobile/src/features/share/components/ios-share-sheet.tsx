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
  SafeAreaInsetsContext,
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
  const keyboardShown = useKeyboardShown();
  const { slide, onCardLayout, dismiss } = useSlideDownClose();
  // 키보드가 뜨면 카드 아래 안전 영역 여백을 뺀다 — 카드가 키보드 위에 붙어 기기 아래 끝에 닿지 않는다
  const cardInsets = keyboardShown ? { ...insets, bottom: 0 } : insets;

  // 키보드가 뜨면 네이티브가 이 화면 전체를 키보드가 가리는 만큼 올린다(`plugins/with-share-extension-clear-sheet`) —
  // RN 은 확장에서 키보드 높이를 0 으로 받아서 여기서는 키보드를 피하지 않는다
  return (
    <View style={styles.backdrop}>
      {/* 카드 바깥을 누르면 닫는다. 화면 읽기에서는 숨긴다 — 화면 읽기는 문지르기(escape)로 닫는다(`ShareSheet`).
          배경 없는 View 는 Fabric 이 네이티브 뷰를 만들지 않을 수 있어서 뷰를 남긴다(collapsable) */}
      <Pressable
        accessible={false}
        collapsable={false}
        importantForAccessibility="no"
        onPress={dismiss}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        onLayout={onCardLayout}
        style={[styles.sheet, { transform: [{ translateY: slide }] }]}
      >
        {/* 카드 안 빈 곳(제목 줄 · 버튼 둘레)을 누르면 키보드만 내린다 — 입력 칸 사이는 ScrollView 가 내린다.
            한글 키보드에는 내리기 키가 없고, 카드 바깥을 누르면 시트가 닫힌다 */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          onPress={Keyboard.dismiss}
          style={styles.cardTouch}
        >
          <SafeAreaInsetsContext.Provider value={cardInsets}>
            <ShareSheet {...props} onClose={dismiss} />
          </SafeAreaInsetsContext.Provider>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * 카드를 화면 아래로 내린 뒤 닫는다. 바로 닫으면 카드가 한 번에 사라지고, iOS 닫힘 애니메이션이 화면 높이의 시트를
 * 그려 내려서 시트가 불쑥 올라왔다 내려가는 것처럼 보인다(12/19 실기기 · 시뮬레이터 녹화). 그 시트는 막지 못해서,
 * Picknic 처럼 카드를 먼저 내려 덜 보이게 한다. 키보드가 떠 있으면 키보드도 함께 내려간다.
 */
function useSlideDownClose() {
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
      toValue: cardHeight.current,
      duration: CLOSE_SLIDE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    }).start(() => close());
  };

  return { slide, onCardLayout, dismiss };
}

/**
 * 키보드가 떠 있나 — 확장에서도 알림은 오지만 위치 · 높이는 0 이라 쓰지 않는다(RN `RCTKeyWindow()` 가 확장에서 nil).
 * 바뀔 때 카드 여백도 키보드와 같은 시간으로 움직인다.
 */
function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardWillShow', (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setShown(true);
    });
    const hide = Keyboard.addListener('keyboardWillHide', (event) => {
      Keyboard.scheduleLayoutAnimation(event);
      setShown(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return shown;
}

const styles = StyleSheet.create({
  // 딤은 그리지 않는다 — iOS 가 시트 뒤를 이미 어둡게 덮는다. 여기서 또 칠하면 시트와 함께 밀려 올라오고 시트 윗변에 경계가 생긴다(12/19 시뮬레이터).
  // 바깥 누르기를 받으려고 보이지 않을 만큼만 칠한다(`iosTouchableBackdrop`)
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: SHARE_COLORS.iosTouchableBackdrop,
  },
  // 공유 시트 시안처럼 위 두 모서리만 둥글게(radius 20), 아래는 화면 끝까지
  sheet: {
    flexShrink: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: SHARE_COLORS.background,
  },
  // 카드가 줄면 안도 같이 준다
  cardTouch: { flexShrink: 1 },
});
