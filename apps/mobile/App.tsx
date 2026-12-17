import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { WebViewShell } from '@/features/shell/web-view-shell';

// 앱은 웹을 띄우는 셸이다 — 화면은 웹(apps/web)에서 만든다(.claude/rules/mobile.md)
export default function App() {
  return (
    <SafeAreaProvider>
      <WebViewShell />
      {/* 웹은 밝은 화면뿐이라 상태 표시줄 글자를 늘 어둡게 둔다 — `auto` 는 휴대폰 다크 모드에서 흰 글자가 되어 흰 배경에 안 보인다(Android 12/16 실기기) */}
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
