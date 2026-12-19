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
} from 'react-native-safe-area-context';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareSheet } from '@/features/share/components/share-sheet';
import { close } from '@/features/share/share-host';

/** 시트가 가장 커질 때의 몫(화면 높이 비율) — 위로 공유한 앱이 조금은 비치게. 임시 값, 시안에서 정한다 */
const MAX_SHEET_RATIO = 0.8;

/**
 * 안드로이드 공유 시트 — ShareActivity(창이 투명한 Activity)가 그린다.
 * 창 전체가 투명해서 딤과 아래 시트를 여기서 그린다(iOS 는 `IosShareSheet` 가 같은 모양을 그린다).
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
  const { height } = useWindowDimensions();

  // 키보드는 화면 전체를 기준으로 피해 시트를 줄인다. 시트 안에서 피하면 자기가 화면 맨 위에 있다고 보고 계산해서
  // 덜 밀어 올린다(입력칸 아래 버튼이 키보드에 가렸다, 12/18 에뮬레이터). 그래서 시트 안(`ShareSheet`)은 키보드를 피하지 않는다.
  return (
    <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
      {/* 딤을 누르면 닫는다. 화면 읽기에서는 숨긴다 — 화면 읽기는 뒤로 가기로 닫는다 */}
      <Pressable
        accessible={false}
        importantForAccessibility="no"
        onPress={close}
        style={StyleSheet.absoluteFill}
      />
      {/* 아래 안전 영역은 시트 안 맨 아래 버튼 줄(`SheetBody`)이 피한다 */}
      <View style={[styles.sheet, { maxHeight: height * MAX_SHEET_RATIO }]}>
        <ShareSheet {...props} onClose={close} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: SHARE_COLORS.backdrop,
  },
  // 내용 높이만큼 아래에 붙는다(웹 담기 시트와 같게). 키보드가 뜨면 줄어든다
  sheet: {
    flexShrink: 1,
    overflow: 'hidden',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: SHARE_COLORS.background,
  },
});
