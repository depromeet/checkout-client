import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  useAnimatedValue,
  useWindowDimensions,
} from 'react-native';

import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { designTokens } from '@checkout/shared';

import { ShareSheet } from '@/features/share/components/share-sheet';
import { ShareToast } from '@/features/share/components/share-toast';
import { close } from '@/features/share/share-host';
import { useBackPress } from '@/features/share/use-back-press';
import { useShareFlow } from '@/features/share/use-share-flow';
import {
  holdsSheet,
  isRequestPending,
  type SharedContent,
  shareToastOf,
} from '@/features/share/utils';

const CLOSE_SLIDE_MS = 200;
const MAX_SHEET_RATIO = 0.8;
const SHEET_MARGIN = 10;
/**
 * 이 값을 `nativeID` 로 단 뷰가 있는 동안 iOS 는 시트를 끌어내려도 닫지 않는다.
 * 찾는 쪽은 plugins/with-share-extension-clear-sheet.js 가 넣는 Swift 코드다 — 바꾸면 같이 바꾼다.
 */
const HOLD_SHEET_ID = 'share-sheet-hold';

/** iOS의 투명한 공유 확장과 안드로이드의 ShareActivity에 같은 시트와 결과 토스트를 그린다. */
export function ShareOverlay(props: SharedContent) {
  const flow = useShareFlow(props);
  const result = shareToastOf(flow.state);
  const { bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const keyboardShown = useKeyboardShown();
  const slide = useAnimatedValue(0);
  const cardHeight = useRef(0);
  const [phase, setPhase] = useState<'sheet' | 'closing' | 'toast'>('sheet');
  // 요청을 보낸 뒤 닫으면 취소한 줄 알지만 저장 · 동의는 남는다 — 결과가 나올 때까지 닫지 않는다.
  // 바깥 누르기 · 화면 읽기의 닫기 동작 · 안드로이드 뒤로 가기는 `dismiss`, iOS 끌어내리기는 HOLD_SHEET_ID 가 막는다(결과 토스트가 끝날 때까지)
  const pending = isRequestPending(flow.state);
  const leaving = phase === 'closing' || result !== null;
  const dismiss = () => {
    if (!pending && !leaving) setPhase('closing');
  };
  const bottomSpace = Math.max(bottom, SHEET_MARGIN);
  useBackPress(dismiss);

  // 시스템 시트를 바로 닫으면 iOS에서 시트가 튀어 보인다. 취소는 카드를 내린 뒤 종료하고,
  // 저장 결과가 있으면 같은 위치에서 확장을 유지한 채 토스트로 바꾼다.
  useEffect(() => {
    if (!leaving || phase === 'toast') return;
    Keyboard.dismiss();
    const animation = Animated.timing(slide, {
      toValue: cardHeight.current + bottomSpace,
      duration: CLOSE_SLIDE_MS,
      easing: Easing.in(Easing.quad),
      useNativeDriver: true,
    });
    animation.start(({ finished }) => {
      if (!finished) return;
      if (phase === 'closing') close();
      else setPhase('toast');
    });
    return () => animation.stop();
  }, [leaving, phase, slide, bottomSpace]);

  return (
    <>
      <Pressable
        accessible={false}
        collapsable={false}
        disabled={leaving}
        importantForAccessibility="no"
        nativeID={holdsSheet(flow.state) ? HOLD_SHEET_ID : undefined}
        onPress={dismiss}
        style={StyleSheet.absoluteFill}
      />
      {phase === 'toast' && result !== null ? (
        <ShareToast kind={result} onView={flow.openApp} />
      ) : (
        <Animated.View
          onLayout={(event) => {
            cardHeight.current = event.nativeEvent.layout.height;
          }}
          pointerEvents={leaving ? 'none' : 'auto'}
          style={[
            styles.sheet,
            {
              marginBottom: keyboardShown ? 0 : bottomSpace,
              maxHeight: height * MAX_SHEET_RATIO,
              transform: [{ translateY: slide }],
            },
          ]}
        >
          <Pressable
            accessible={false}
            importantForAccessibility="no"
            onPress={Keyboard.dismiss}
            style={styles.cardTouch}
          >
            <ShareSheet flow={flow} onClose={dismiss} source={props} />
          </Pressable>
        </Animated.View>
      )}
    </>
  );
}

/** 키보드 위에서는 카드 아래 안전 영역 여백을 뺀다. */
function useKeyboardShown(): boolean {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(
      ios ? 'keyboardWillShow' : 'keyboardDidShow',
      (event) => {
        if (ios) Keyboard.scheduleLayoutAnimation(event);
        setShown(true);
      },
    );
    const hide = Keyboard.addListener(
      ios ? 'keyboardWillHide' : 'keyboardDidHide',
      (event) => {
        if (ios) Keyboard.scheduleLayoutAnimation(event);
        setShown(false);
      },
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  return shown;
}

const styles = StyleSheet.create({
  sheet: {
    marginHorizontal: SHEET_MARGIN,
    flexShrink: 1,
    overflow: 'hidden',
    borderRadius: 24,
    backgroundColor: designTokens.colors.white,
  },
  cardTouch: { flexShrink: 1 },
});
