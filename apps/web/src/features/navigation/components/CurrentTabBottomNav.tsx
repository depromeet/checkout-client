'use client';

/**
 * 지금 주소가 탭 첫 화면(`toActiveTab`)이고, 화면 입구(`MemberGate`)가 들여보낸 회원일 때만 하단 탭을 둔다 —
 * 루트 레이아웃은 서버라 주소를 못 읽어 여기서 가른다. 루트 레이아웃에 있어 탭을 옮겨도 하단 탭이 다시 그려지지 않는다.
 * 회원 확인 전 · 가입 동의가 남은 사람에게는 안쪽 화면처럼 하단 탭도 가린다. 입구 검사와 같은 내 정보(A-5) 캐시를 읽어 요청이 더 나가지 않는다.
 * 하단 탭이 없는 화면이면(로그인 등) 내 정보를 묻지 않는다 — 로그인 화면에서 물으면 401 → 다시 로그인 화면으로 맴돈다.
 * 그래서 조회를 미룰 수 있는 `useQuery` 를 쓰고(C-17 예외) 하단 탭이 없는 화면이면 `enabled` 로 끈다. 받는 중 · 실패에는 탭을 가리기만 하고, 실패는 입구의 경계가 보인다.
 * `skipToken` 으로 끄지 않는다 — 같은 내 정보를 보는 화면들은 그릴 때마다 자기 설정을 조회에 덮어써, 하단 탭이 넣은 `skipToken` 이 남으면
 * 다른 화면이 켜 둔 내 정보를 무효화할 때 첫 시도가 실패하고 재시도(1초 뒤)에야 다시 받는다(#355).
 * iOS 앱에서는 이 화면들의 밀어서 뒤로 가기도 막는다(`useBlockEdgeSwipe`).
 */
import { usePathname } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { memberQueries } from '@/features/member/member-queries';
import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';
import { toActiveTab } from '@/features/navigation/utils';
import { useBlockEdgeSwipe } from '@/lib/useBlockEdgeSwipe';

export function CurrentTabBottomNav() {
  const pathname = usePathname();
  const activeTab = toActiveTab(pathname);
  const hasNav = activeTab !== null;
  useBlockEdgeSwipe(hasNav);
  const { data } = useQuery({
    ...memberQueries.me(),
    enabled: hasNav,
    // 입구(MemberGate)와 같은 까닭으로 창으로 돌아올 때 · 다시 연결될 때는 묻지 않는다
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
  const isMember = data !== undefined && !data.termsAgreementRequired;

  return (
    activeTab !== null && isMember && <AppBottomNav activeTab={activeTab} />
  );
}
