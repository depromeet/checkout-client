import { StyleSheet, View } from 'react-native';

import {
  initialWindowMetrics,
  SafeAreaProvider,
} from 'react-native-safe-area-context';

import { ShareOverlay } from '@/features/share/components/share-overlay';
import { SharedFileHandoff } from '@/features/share/components/shared-file-handoff';
import type { SharedContent } from '@/features/share/utils';

/**
 * iOS는 시트 뒤에 시스템이 딤을 그린다.
 * 확장에서는 RN이 키보드 높이를 0으로 받아 네이티브에서 이 화면 전체를 올린다(expo-share-extension 의 Swift 패치).
 */
export function IosShareSheet(props: SharedContent) {
  const [fileUri] = props.files ?? [];
  if (fileUri !== undefined) return <SharedFileHandoff uri={fileUri} />;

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
    // 시안 색이 아니다 — 눈에 보이지 않을 만큼만 칠한다. 완전히 투명한 곳은 iOS 가 터치를 확장에 넘기지 않아
    // 바깥 누르기로 닫히지 않았다(12/20 시뮬레이터, 확장 창 제스처에도 터치가 오지 않음)
    backgroundColor: 'rgba(0, 0, 0, 0.01)',
  },
});
