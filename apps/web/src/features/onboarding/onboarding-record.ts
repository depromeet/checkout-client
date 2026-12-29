// 온보딩 · 저장 방법 안내를 봤는지 — 서버에 두지 않고 기기에 남긴다(PRD COMMON-08 · COMMON-09).
// 앱을 지우면 웹뷰 저장소도 지워져, 다시 설치하거나 다른 기기면 다시 보인다. 저장소가 막히면 본 것을 남기지 못해 다음에 켤 때 다시 보인다.
import { getAccessToken } from '@/lib/api/access-token';

const ONBOARDING_DONE_KEY = 'checkout.onboardingDone';
const SAVE_GUIDE_DONE_KEY = 'checkout.saveGuideDone';
/** 앱을 켜 둔 동안만 남는 칸 — 공유 시트로 들어온 사람은 이번에는 온보딩을 건너뛰고, 다음에 그냥 켜면 본다 */
const ONBOARDING_SKIPPED_KEY = 'checkout.onboardingSkipped';

function read(storage: () => Storage, key: string): boolean {
  try {
    return storage().getItem(key) !== null;
  } catch {
    return false;
  }
}

function write(storage: () => Storage, key: string) {
  try {
    storage().setItem(key, '1');
  } catch {
    // 남기지 못하면 다음에 다시 보인다
  }
}

// 저장소가 막힌 브라우저는 `window.localStorage` 를 읽는 것만으로 예외를 던져, 부르는 때에 꺼낸다
const local = () => window.localStorage;
const session = () => window.sessionStorage;

export function shouldShowOnboarding(): boolean {
  return (
    !read(local, ONBOARDING_DONE_KEY) && !read(session, ONBOARDING_SKIPPED_KEY)
  );
}

/**
 * 온보딩이 나오기 전부터 쓰던 사람인가 — 로그인이 저절로 만료되면 액세스 토큰이 기기에 남는다.
 * 직접 로그아웃한 사람은 토큰도 지워져 처음 온 사람과 가릴 수 없다.
 */
export function hasExpiredLogin(): boolean {
  return getAccessToken() !== null;
}

export function finishOnboarding() {
  write(local, ONBOARDING_DONE_KEY);
}

export function skipOnboardingForNow() {
  write(session, ONBOARDING_SKIPPED_KEY);
}

export function isSaveGuideDone(): boolean {
  return read(local, SAVE_GUIDE_DONE_KEY);
}

export function finishSaveGuide() {
  write(local, SAVE_GUIDE_DONE_KEY);
}
