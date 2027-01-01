import type { TermsType } from '@/features/member/api/terms-type.schema';

/**
 * 화면에 보여 주는 약관 글의 버전 — 동의할 때 함께 보낸다(A-4 `versions`, #487).
 * 서버가 주는 버전(A-6)을 보내지 않는다. 옛 화면에서 동의한 회원이 새 글에 동의한 것으로 남는다.
 * 다시 동의받을 만큼 글을 바꿀 때 그 글과 같은 PR 에서 올린다. 앱 공유 시트(`share-api.ts`)도 `AI_TRANSFER` 를 따로 갖고 있어 함께 올린다.
 * 이용약관 · 처리방침은 2027-01-05 에 글이 바뀌어도 다시 동의받지 않아 1 이다(PRD COMMON-03).
 */
export const TERMS_VERSIONS: Record<TermsType, string> = {
  SERVICE: '1',
  PRIVACY: '1',
  /** 2 — 담은 이미지와 인스타그램 게시물의 첫 이미지를 보내는 정보에 더했다 */
  AI_TRANSFER: '2',
};
