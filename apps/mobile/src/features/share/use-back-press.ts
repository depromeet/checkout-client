import { useEffect, useEffectEvent } from 'react';
import { BackHandler } from 'react-native';

/**
 * 안드로이드 뒤로 가기를 이 화면이 받는다(iOS 에는 없다).
 * 공유 시트는 앱(WebViewShell)과 JS 런타임이 같아 받는 곳 목록도 하나이고, 나중에 등록한 쪽이 먼저 받는다.
 * 늘 `true` 를 돌려줘 뒤에 켜져 있는 앱까지 넘기지 않는다 — 넘기면 시트는 그대로이고 앱의 웹뷰가 뒤로 간다(결정 기록 0027).
 */
export function useBackPress(onBack: () => void) {
  const handleBack = useEffectEvent(onBack);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handleBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, []);
}
