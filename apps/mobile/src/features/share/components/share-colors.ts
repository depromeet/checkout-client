// 공유 시트 색 — 웹 디자인 토큰(`apps/web/src/styles/tokens/tokens.css`) 값을 옮겼다. 화면은 웹 담기 영역(SavePanel)과 같은 모양이다
export const SHARE_COLORS = {
  background: '#FFFFFF',
  /** gray-900 52% — 웹 BottomSheet 딤(안드로이드 공유 시트 바깥) */
  backdrop: 'rgba(23, 23, 25, 0.52)',
  /**
   * iOS 공유 시트 바깥 — 눈에 보이지 않을 만큼만 칠한다. 완전히 투명한 곳은 iOS 가 터치를 확장에 넘기지 않아
   * 바깥 누르기로 닫히지 않았다(12/20 시뮬레이터, 확장 창 제스처에도 터치가 오지 않음). 딤은 iOS 가 따로 그린다
   */
  iosTouchableBackdrop: 'rgba(0, 0, 0, 0.01)',
  /** gray-900 — 글자, 입력 칸 포커스 테두리 */
  text: '#171719',
  /** gray-500 — 보조 글자, 남은 횟수 */
  subText: '#70737C',
  /** gray-300 — 입력 칸 안내 글자 · 메모 글자 수 */
  placeholder: '#AEB0B6',
  /** gray-300 — 링크 카드 아래 줄(링크) */
  linkText: '#AEB0B6',
  /** gray-150 — 웹 TextField · TextArea 테두리 */
  fieldBorder: '#E1E2E4',
  /** primary-400 — 웹 입력 칸 오류 테두리 */
  fieldErrorBorder: '#FF7357',
  /** gray-100 — 꺼진 입력 칸 테두리, dev 입력 칸 */
  border: '#EAEBEC',
  /** gray-0 — 꺼진 입력 칸 바탕, 링크 카드 바탕 */
  surface: '#F7F7F8',
  /** gray-200 — 웹 바텀시트 손잡이 */
  handle: '#C2C4C8',
  /** primary-500 — 웹 Button primary, 입력 칸 오류 글자, 강조한 남은 횟수 */
  primary: '#FF4524',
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
  /** semantic foreground negative — dev 입력 칸 오류 */
  negative: '#FF4242',
} as const;
