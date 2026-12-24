import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WebViewShell } from '@/features/shell/web-view-shell';

// 앱은 웹을 띄우는 셸이다 — 화면은 웹(apps/web)에서 만든다(.claude/rules/mobile.md)
export default function App() {
  return (
    // `initialMetrics` 를 주지 않는다 — 셸이 앱 화면보다 먼저 그려져, 공유 시트에서 연 앱이 갈 화면을 읽지 못하고 첫 화면으로 열린다(Android, 결정 기록 0027)
    <SafeAreaProvider>
      <WebViewShell />
      {/* 웹은 밝은 화면뿐이라 상태 표시줄 글자를 늘 어둡게 둔다 — `auto` 는 휴대폰 다크 모드에서 흰 글자가 되어 흰 배경에 안 보인다(Android 12/16 실기기) */}
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
