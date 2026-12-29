import { useEffect } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

/** 새로 나온 안내를 iOS VoiceOver 가 읽게 한다. 안드로이드는 글자에 단 `accessibilityLiveRegion` 이 읽어서 또 읽지 않는다 */
export function useAnnounceOnIos(message: string | null) {
  useEffect(() => {
    if (Platform.OS !== 'ios' || message === null) return;
    AccessibilityInfo.announceForAccessibility(message);
  }, [message]);
}
