import { ROUTES } from '@/lib/routes';

/** 하단 탭 — PRD COMMON-06 "왼쪽부터 컬렉션 · 챗봇 · 가져오기" */
export const TAB_ROUTES = [
  ROUTES.collection,
  ROUTES.chat,
  ROUTES.import,
] as const;

export type TabRoute = (typeof TAB_ROUTES)[number];

/**
 * 지금 주소가 탭 첫 화면이면 그 탭, 아니면 null — 하단 탭은 탭 첫 화면에서만 보인다.
 * 탭 아래 화면(상세 등) · 마이페이지 · 로그인은 뒤로가기만 둔다(시안).
 */
export function toActiveTab(pathname: string): TabRoute | null {
  return TAB_ROUTES.find((route) => route === pathname) ?? null;
}
