// 약관 변경 공지를 닫았는지 — 기기마다 한 번만 띄우려고 localStorage 에 닫은 공지의 시행일을 남긴다(#405).
// 시행일로 가려 다음 변경 공지는 다시 뜬다. 저장소가 막힌 브라우저에서는 읽지 못한 것으로 보고, 열어 둔 동안만 다시 띄우지 않는다(`TermsChangeNotice`).
const CONFIRMED_KEY = 'checkout.termsChangeConfirmed';
/** 공지를 닫은 것을 같은 문서에 알리는 이벤트 — `storage` 이벤트는 다른 탭에만 온다 */
const CONFIRMED_EVENT = 'checkout:terms-change-confirmed';

export function isTermsChangeConfirmed(effectiveAt: string): boolean {
  try {
    return window.localStorage.getItem(CONFIRMED_KEY) === effectiveAt;
  } catch {
    return false;
  }
}

export function confirmTermsChange(effectiveAt: string) {
  try {
    window.localStorage.setItem(CONFIRMED_KEY, effectiveAt);
  } catch {
    // 남기지 못하면 다음에 들어올 때 다시 뜬다
  }
  window.dispatchEvent(new Event(CONFIRMED_EVENT));
}

/** 공지를 닫을 때를 듣는다 — 닫힌 뒤 이어서 띄울 시트(`SaveGuideSheet`)가 쓴다 */
export function subscribeTermsChangeConfirmation(
  onChange: () => void,
): () => void {
  window.addEventListener(CONFIRMED_EVENT, onChange);
  return () => window.removeEventListener(CONFIRMED_EVENT, onChange);
}
