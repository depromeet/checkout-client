import { KeyboardAvoidingView, StyleSheet } from 'react-native';

import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import { ShareOverlay } from '@/features/share/components/share-overlay';
import { SharedFileHandoff } from '@/features/share/components/shared-file-handoff';
import type { SharedContent } from '@/features/share/utils';

/**
 * 투명한 ShareActivity 안에서 딤을 그린다. 시트 안에서 키보드를 피하면 버튼이 가려져
 * 화면 전체를 기준으로 키보드 높이만큼 줄인다.
 */
export function AndroidShareSheet(props: SharedContent) {
  const [fileUri] = props.files ?? [];
  if (fileUri !== undefined) return <SharedFileHandoff uri={fileUri} />;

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
    // ⚠️ C-56 예외: 시트 바깥 딤(검정 20%) — 토큰에 없어 시안 값 그대로 쓴다
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
  },
});
