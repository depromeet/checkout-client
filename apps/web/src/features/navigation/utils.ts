import { isConsentRequiredError } from '@/features/member/utils';
import { SessionExpiredError } from '@/lib/api/api-error';
import { ROUTES } from '@/lib/routes';

/** 하단 탭 — 시안 `Bottom Navigation` 의 Active(Collection · Chat · MY) 순서. PRD COMMON-06 은 아직 셋째가 가져오기다 */
export const TAB_ROUTES = [
  ROUTES.collection,
  ROUTES.chat,
  ROUTES.mypage,
] as const;

export type TabRoute = (typeof TAB_ROUTES)[number];

/**
 * 지금 주소가 탭 첫 화면이면 그 탭, 아니면 null — 하단 탭은 탭 첫 화면에서만 보인다.
 * 탭 아래 화면(상세 등) · 로그인은 뒤로가기만 둔다(시안).
 */
export function toActiveTab(pathname: string): TabRoute | null {
  return TAB_ROUTES.find((route) => route === pathname) ?? null;
}

/**
 * 하단 탭을 두는 화면인가 — 탭 첫 화면과 가져오기.
 * 가져오기는 탭에서 빠졌지만 뒤로 가기가 없는 화면이라, 켜진 탭 없이 하단 탭을 남겨 다른 화면으로 나갈 수 있게 한다
 */
export function hasBottomNav(pathname: string): boolean {
  return toActiveTab(pathname) !== null || pathname === ROUTES.import;
}

interface FirstScreenInput {
  /** C-1 의 `hasSavedItems` — 정리 중 · 정리 실패도 세고 지운 저장물은 뺀다(서버). 아직 못 받았으면 null */
  hasSavedItems: boolean | null;
  error: Error | null;
  isFetching: boolean;
}

/**
 * 첫 화면(`/`)에서 보낼 곳 — 저장물이 있으면 채팅, 없으면 컬렉션(PRD COMMON-06). 아직 모르면 null.
 * 다시 받는 중이면 옛 캐시로 정하지 않고 기다린다. 못 받았으면 옛 값이 있어도 컬렉션으로 보낸다(PRD 에 없어 정한 값, #461).
 * 로그인이 끝났거나(API 클라이언트가 로그인 화면으로) 가입 동의가 남은(입구 `MemberGate` 가 가입 동의로) 실패는
 * 보내는 곳이 따로 있어 기다린다 — 여기서 컬렉션으로 보내면 로그인 · 동의를 마친 뒤 컬렉션으로 돌아온다
 */
export function toFirstScreen({
  hasSavedItems,
  error,
  isFetching,
}: FirstScreenInput): TabRoute | null {
  if (isFetching) return null;
  if (error !== null)
    return error instanceof SessionExpiredError || isConsentRequiredError(error)
      ? null
      : ROUTES.collection;
  if (hasSavedItems === null) return null;
  return hasSavedItems ? ROUTES.chat : ROUTES.collection;
}

/** 앱에서 하단 탭을 눌렀을 때 방문 기록을 다루는 방법 — `back` 은 `steps` 칸 앞에 있는 그 탭으로 돌아간다 */
export type TabMove =
  { type: 'push' } | { type: 'replace' } | { type: 'back'; steps: number };

interface TabMoveInput {
  /** 이 앱의 방문 기록 경로 — 오래된 것부터. 모르면 빈 배열 */
  history: string[];
  /** `history` 에서 지금 화면의 자리 */
  currentIndex: number;
  pathname: string;
  target: TabRoute;
}

/**
 * 앱의 탭 이동 — 지나온 탭을 기록에 쌓지 않는다. 쌓으면 Android 뒤로 가기가 지나온 탭을 하나씩 거슬러 간다.
 * 처음 열린 탭(채팅 또는 컬렉션, `toFirstScreen`)만 밑에 남겨, 다른 탭에서 뒤로 가면 그 탭이고 거기서 뒤로 가면 앱이 닫힌다(#478).
 * 가려는 탭이 이미 밑에 있으면(챗봇, 컬렉션에서 연 마이페이지 · 가져오기) 거기로 돌아간다 — 새로 열면 뒤로 갔을 때 같은 탭이 또 나온다.
 * 마지막 로그인 화면보다 앞의 기록으로는 돌아가지 않는다 — 다른 계정으로 로그인했으면 앞 계정이 보던 화면이 저장된 채 되살아날 수 있다.
 * 기록을 모르면 처음 열린 탭도 알 수 없어 채팅에서만 쌓는다 — 모든 탭을 처음으로 보면 옮길 때마다 쌓인다
 */
export function toTabMove({
  history,
  currentIndex,
  pathname,
  target,
}: TabMoveInput): TabMove {
  if (pathname === target) return { type: 'replace' };
  const visited = history.slice(0, currentIndex);
  const loginIndex = visited.lastIndexOf(ROUTES.login);
  const targetIndex = visited.lastIndexOf(target);
  if (targetIndex > loginIndex)
    return { type: 'back', steps: currentIndex - targetIndex };
  const hasTabBelow = visited
    .slice(loginIndex + 1)
    .some((path) => toActiveTab(path) !== null);
  const isFirstTab =
    history.length === 0
      ? pathname === ROUTES.chat
      : toActiveTab(pathname) !== null && !hasTabBelow;
  return isFirstTab ? { type: 'push' } : { type: 'replace' };
}

/**
 * 키보드가 열렸다고 볼 높이 차이(px) — 주소창이 접히고 펴지며 생기는 차이(수십)보다 크고, 휴대폰 키보드(수백)보다 작게.
 * 실기기에서 재어 맞춘다(#179)
 */
export const KEYBOARD_MIN_HEIGHT = 150;

/** 키보드가 뜨는 글 칸 — 체크 · 라디오는 키보드가 없어 뺀다 */
const TEXT_ENTRY = 'textarea, input:not([type=checkbox],[type=radio])';

export function isTextEntry(element: Element | null): boolean {
  return element !== null && element.matches(TEXT_ENTRY);
}

interface KeyboardState {
  /** 지금 포커스가 글 칸에 있나 */
  textEntryFocused: boolean;
  /** 바로 전에 열림으로 봤나 */
  wasOpen: boolean;
  /** 지금 화면에 보이는 높이(`visualViewport.height` × 확대 배율) */
  viewportHeight: number;
  /** 바로 전에 잰 보이는 높이 */
  previousHeight: number;
  /** 키보드 없이 보이던 높이 — 글 칸 포커스 전에 잰 값 */
  fullHeight: number;
}

/**
 * 휴대폰 키보드가 열렸나 — 글 칸에 포커스가 있고, 보이는 높이가 키보드만큼 줄었을 때 연다.
 * 포커스만 보면 키보드가 없는 화면(데스크톱 크롬의 휴대폰 흉내)이나 키보드를 내린 채 포커스가 남은 때(Android 뒤로 키)도 열렸다고 잘못 본다.
 * 연 뒤 포커스가 글 칸을 떠나도 보이는 높이가 커지기 전(키보드가 내려가기 전)까지는 열림이다 — Android Chrome 은 누른 버튼에 포커스를 주는데,
 * 그 순간 닫힘으로 보면 키보드가 아직 떠 있는데 화면 배치가 바뀌어 버튼의 click 이 다른 요소에 떨어진다(#258).
 * 높이가 커지면 바로 닫는다 — 키보드 없던 높이(fullHeight)가 실제보다 크게 남은 때(키보드를 연 채 화면을 돌림)에도 표시가 남지 않게.
 * 창 높이(innerHeight)와 비교하지 않는다 — iOS · Android Chrome 은 키보드가 창을 줄이지 않지만, Android 앱 웹뷰는 창까지 줄인다
 */
export function isKeyboardOpen({
  textEntryFocused,
  wasOpen,
  viewportHeight,
  previousHeight,
  fullHeight,
}: KeyboardState): boolean {
  const shrunk = fullHeight - viewportHeight >= KEYBOARD_MIN_HEIGHT;
  if (textEntryFocused) return shrunk;
  return wasOpen && viewportHeight <= previousHeight && shrunk;
}
