// 서비스가 한국 사용자 대상이라 날짜는 한국 시간으로 자른다 — 기기 시간대에 따라 가입일이 하루 갈리지 않게
const SERVICE_TIME_ZONE = 'Asia/Seoul';

const DATE_PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: SERVICE_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** 서버 시각(ISO)을 시안 날짜 모양 `2026.12.12` 로 */
export function formatDate(isoDateTime: string) {
  // en-CA 는 `2026-12-12` 로 찍는다 — 시안 구분자 점으로 바꾼다
  return DATE_PARTS.format(new Date(isoDateTime)).replaceAll('-', '.');
}

const UNAUTHORIZED = 401;

/**
 * 화면 입구(`MemberGate`)가 할 일.
 * - `checking`: 내 정보를 받는 중 — 안쪽은 그려 두되 가린다
 * - `needs-consent`: 가입 동의가 남았다 — 가입 동의 화면으로 보낸다
 * - `leaving`: 401 — API 클라이언트가 이미 로그인 화면으로 옮기는 중이라 실패 문구를 띄우지 않는다
 * - `failed`: 그 밖의 실패 — 실패 문구와 [다시 시도하기]
 * - `ready`: 안쪽 화면을 보인다
 */
export type MemberGateState =
  'checking' | 'needs-consent' | 'leaving' | 'failed' | 'ready';

interface MemberEntry {
  /** 내 정보(A-5) 쿼리의 상태 */
  status: 'pending' | 'error' | 'success';
  /** 다시 받는 중인가 */
  isFetching: boolean;
  /** 받은 내 정보의 `termsAgreementRequired` — 아직 못 받았으면 null */
  termsAgreementRequired: boolean | null;
  /** 실패한 응답의 HTTP 상태 — 응답을 못 받았거나 실패가 아니면 null */
  errorStatus: number | null;
}

export function toMemberGateState({
  status,
  isFetching,
  termsAgreementRequired,
  errorStatus,
}: MemberEntry): MemberGateState {
  if (status === 'error')
    return errorStatus === UNAUTHORIZED ? 'leaving' : 'failed';
  if (status === 'pending' || termsAgreementRequired === null)
    return 'checking';
  if (!termsAgreementRequired) return 'ready';
  // 가입 동의를 저장한 직후에는 캐시에 옛 값(동의 남음)이 있다 — 다시 받는 동안은 보내지 않는다
  return isFetching ? 'checking' : 'needs-consent';
}

/**
 * 가입 동의 화면 입구(`SignupConsentGate`)가 할 일 — `MemberGate` 의 반대 방향이다.
 * - `checking` · `leaving` · `failed`: `MemberGateState` 와 같다
 * - `agreed`: 가입 동의를 이미 마쳤다 — 양식을 보이지 않고 돌아갈 곳(`?next=`)으로 보낸다
 * - `ready`: 가입 동의가 남았다 — 양식을 보인다
 */
export type SignupConsentGateState =
  'checking' | 'agreed' | 'leaving' | 'failed' | 'ready';

export function toSignupConsentGateState({
  status,
  isFetching,
  termsAgreementRequired,
  errorStatus,
}: MemberEntry): SignupConsentGateState {
  if (status === 'error')
    return errorStatus === UNAUTHORIZED ? 'leaving' : 'failed';
  if (status === 'pending' || termsAgreementRequired === null)
    return 'checking';
  if (termsAgreementRequired) return 'ready';
  // 캐시에 남은 옛 값(동의 마침)을 다시 받는 동안은 보내지 않는다 — 약관 버전이 바뀌었으면 양식을 보여야 한다
  return isFetching ? 'checking' : 'agreed';
}
