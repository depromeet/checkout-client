// 공유 시트 색 — 웹 디자인 토큰(`apps/web/src/styles/tokens/tokens.css`) 값을 옮겼다. 배치와 투명도는 IMPORT-09 시안을 따른다.
export const SHARE_COLORS = {
  background: '#FFFFFF',
  /** black 20% — 공유 시트 바깥(안드로이드) */
  backdrop: 'rgba(0, 0, 0, 0.2)',
  /**
   * iOS 공유 시트 바깥 — 눈에 보이지 않을 만큼만 칠한다. 완전히 투명한 곳은 iOS 가 터치를 확장에 넘기지 않아
   * 바깥 누르기로 닫히지 않았다(12/20 시뮬레이터, 확장 창 제스처에도 터치가 오지 않음). 딤은 iOS 가 따로 그린다
   */
  iosTouchableBackdrop: 'rgba(0, 0, 0, 0.01)',
  /** gray-900 — 글자, 입력 칸 포커스 테두리 */
  text: '#171719',
  /** gray-700 — 보조 버튼 · 토스트 본문 */
  secondaryText: '#37383C',
  /** gray-600 — 토스트 버튼 */
  toastAction: '#5A5C63',
  /** gray-500 — 보조 글자 */
  subText: '#70737C',
  /** gray-400 */
  remaining: '#989BA2',
  /** gray-300 — 입력 칸 안내 글자 · 메모 글자 수 */
  placeholder: '#AEB0B6',
  /** gray-300 — 링크 카드 아래 줄(링크) */
  linkText: '#AEB0B6',
  /** primary-400 — 웹 입력 칸 오류 테두리 */
  fieldErrorBorder: '#FF7357',
  /** gray-100 — 메모 · dev 입력 칸 테두리 */
  border: '#EAEBEC',
  /** gray-0 — 꺼진 입력 칸 바탕, 링크 카드 바탕 */
  surface: '#F7F7F8',
  /** gray-150 */
  handle: '#E1E2E4',
  /** primary-500 — 웹 Button primary, 입력 칸 오류 글자, 강조한 남은 개수 */
  primary: '#FF4524',
  /** primary-400 — 버튼 왼쪽 아래 그라데이션 */
  primaryHighlight: '#FF7357',
  /** primary-600 — 웹 Button primary 누름 */
  primaryPressed: '#DC331A',
  /** gray-50 — 웹 Button secondary 바탕 */
  secondary: '#F4F4F5',
  /** gray-100 — 웹 Button secondary 누름 */
  secondaryPressed: '#EAEBEC',
  /** gray-50 — 웹 Button 꺼짐 배경 */
  disabledBackground: '#F4F4F5',
  /** gray-200 — 웹 Button 꺼짐 글자 */
  disabledText: '#C2C4C8',
  /** white 84% */
  toast: 'rgba(255, 255, 255, 0.84)',
  /** semantic foreground positive */
  positive: '#00BF40',
  /** semantic foreground negative — dev 입력 칸 오류 */
  negative: '#FF4242',
} as const;
