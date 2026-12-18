// 임시 화면 색 — 웹 디자인 토큰(`apps/web/src/styles/tokens/tokens.css`) 값을 옮겼다. 시안이 나오면 화면과 함께 바꾼다
export const SHARE_COLORS = {
  background: '#FFFFFF',
  /** gray-900 52% — 웹 BottomSheet 딤(안드로이드 공유 시트 바깥) */
  backdrop: 'rgba(23, 23, 25, 0.52)',
  /** gray-900 */
  text: '#171719',
  /** gray-500 */
  subText: '#70737C',
  /** gray-100 */
  border: '#EAEBEC',
  /** gray-0 */
  surface: '#F7F7F8',
  /** primary-500 — 웹 Button primary */
  primary: '#FF4524',
  /** primary-600 — 웹 Button primary 누름 */
  primaryPressed: '#DC331A',
  /** gray-50 — 웹 Button 꺼짐 배경 */
  disabledBackground: '#F4F4F5',
  /** gray-200 — 웹 Button 꺼짐 글자 */
  disabledText: '#C2C4C8',
  /** semantic foreground negative */
  negative: '#FF4242',
} as const;
