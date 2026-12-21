import { StyleSheet, View } from 'react-native';

import type { InitialProps } from 'expo-share-extension';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareOverlay } from '@/features/share/components/share-overlay';

/**
 * iOS는 시트 뒤에 시스템이 딤을 그린다. 완전히 투명한 곳의 터치는 확장에 오지 않아 배경을 옅게 칠한다.
 * 확장에서는 RN이 키보드 높이를 0으로 받아 네이티브에서 이 화면 전체를 올린다(plugins/with-share-extension-clear-sheet).
 */
export function IosShareSheet(props: InitialProps) {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <View style={styles.backdrop}>
        <ShareOverlay {...props} />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: SHARE_COLORS.iosTouchableBackdrop,
  },
});
