import { KeyboardAvoidingView, StyleSheet } from 'react-native';

import type { InitialProps } from 'expo-share-extension';
import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import { SHARE_COLORS } from '@/features/share/components/share-colors';
import { ShareOverlay } from '@/features/share/components/share-overlay';

/**
 * 투명한 ShareActivity 안에서 딤을 그린다. 시트 안에서 키보드를 피하면 버튼이 가려져
 * 화면 전체를 기준으로 키보드 높이만큼 줄인다.
 */
export function AndroidShareSheet(props: InitialProps) {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <KeyboardAvoidingView behavior="padding" style={styles.backdrop}>
        <ShareOverlay {...props} />
      </KeyboardAvoidingView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: SHARE_COLORS.backdrop,
  },
});
