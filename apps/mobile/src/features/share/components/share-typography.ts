import { Platform, type TextStyle } from 'react-native';

/**
 * 공유 시트 글자에 시스템 글자 크기 배율을 쓸지 — 모든 Text · TextInput 의 `allowFontScaling` 에 준다.
 * iOS 공유 확장에서는 RN 이 배율을 0 으로 읽어 모든 글자가 크기와 상관없이 같은 크기로 그려진다
 * (`RCTFontSizeMultiplier` 가 `RCTSharedApplication()` 에서 읽는데, 앱 확장에서는 nil 이다). 그래서 iOS 는 배율을 끄고 정한 크기로 그린다.
 * 안드로이드는 앱 안의 화면이라 배율이 맞게 들어온다.
 */
export const SHARE_FONT_SCALING = Platform.OS === 'android';

// 공유 시트 글자 — 웹 타이포 토큰(`apps/web/src/styles/tokens/tokens.css` 의 `typo-*`) 크기 · 줄 높이 · 굵기를 옮겼다.
// 글자 간격은 웹의 em 을 글자 크기에 곱해 pt 로 바꿨다. 글꼴은 시스템 글꼴이다(웹은 Pretendard — 앱에 글꼴을 넣을지는 따로 정한다)
export const SHARE_TYPO = {
  /** typo-heading-2-bold — 시트 제목 */
  heading2Bold: {
    fontSize: 20,
    lineHeight: 28,
    letterSpacing: -0.24,
    fontWeight: '600',
  },
  /** typo-body-1-normal-bold — 큰 버튼 */
  body1NormalBold: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.09,
    fontWeight: '600',
  },
  /** typo-body-1-normal-regular — 입력 칸 글자 */
  body1NormalRegular: {
    fontSize: 16,
    lineHeight: 24,
    letterSpacing: 0.09,
    fontWeight: '400',
  },
  /** typo-body-2-normal-bold — 링크 카드 제목 */
  body2NormalBold: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.14,
    fontWeight: '600',
  },
  /** typo-body-2-normal-medium — 남은 개수 · 토스트 */
  body2NormalMedium: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.14,
    fontWeight: '500',
  },
  /** typo-body-2-normal-regular — 로그인 설명 · 실패 안내 */
  body2NormalRegular: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: 0.14,
    fontWeight: '400',
  },
  /** typo-label-1-normal-bold — 작은 버튼 */
  label1NormalBold: {
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0.2,
    fontWeight: '600',
  },
  /** typo-caption-1-regular — 칸 아래 안내 · 메모 글자 수 */
  caption1Regular: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    fontWeight: '400',
  },
} as const satisfies Record<string, TextStyle>;
