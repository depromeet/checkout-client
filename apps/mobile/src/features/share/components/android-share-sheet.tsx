import {
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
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

/** 시트 위로 공유한 앱이 비치는 몫(화면 높이 비율) — 임시 값, 시안에서 정한다 */
const BACKDROP_RATIO = 0.2;

/**
 * 안드로이드 공유 시트 — ShareActivity(창이 투명한 Activity)가 그린다.
 * iOS 는 시스템이 공유 확장을 시트로 띄워 주지만 안드로이드는 창 전체가 투명해서, 딤과 아래 시트를 여기서 그린다.
 * 시트 안은 iOS 와 같은 `ShareSheet` 다.
 */
export function AndroidShareSheet(props: InitialProps) {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <SheetFrame {...props} />
    </SafeAreaProvider>
  );
}

function SheetFrame(props: InitialProps) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  // 키보드는 화면 전체를 기준으로 피해 시트를 줄인다. ShareSheet 안의 KeyboardAvoidingView 는 자기가 화면 맨 위에 있다고 보고 계산해서,
  // 아래 시트 안에서는 덜 밀어 올린다(입력칸 아래 버튼이 키보드에 가렸다, 12/18 에뮬레이터). 시트가 줄면 안쪽은 0 으로 계산된다.
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
      {/* 딤을 누르면 닫는다. 화면 읽기에서는 숨긴다 — 시트 머리의 [닫기]가 같은 일을 한다 */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={close}
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          styles.sheet,
          { marginTop: height * BACKDROP_RATIO, paddingBottom: insets.bottom },
        ]}
      >
        <ShareSheet {...props} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: SHARE_COLORS.backdrop },
  sheet: {
    flex: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: SHARE_COLORS.background,
  },
});
