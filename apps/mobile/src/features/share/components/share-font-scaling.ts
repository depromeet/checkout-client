import { Platform } from 'react-native';

/**
 * 공유 시트 글자에 시스템 글자 크기 배율을 쓸지 — 모든 Text · TextInput 의 `allowFontScaling` 에 준다.
 * iOS 공유 확장에서는 RN 이 배율을 0 으로 읽어 모든 글자가 크기와 상관없이 같은 크기로 그려진다
 * (`RCTFontSizeMultiplier` 가 `RCTSharedApplication()` 에서 읽는데, 앱 확장에서는 nil 이다). 그래서 iOS 는 배율을 끄고 정한 크기로 그린다.
 * 안드로이드는 앱 안의 화면이라 배율이 맞게 들어온다.
 */
export const SHARE_FONT_SCALING = Platform.OS === 'android';
