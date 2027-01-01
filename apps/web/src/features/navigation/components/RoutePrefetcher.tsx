'use client';

/**
 * 화면에 있는 링크가 여는 화면의 첫 조회를 미리 받는다 — 눌렀을 때 로딩 표시 없이 바로 그려지게(C-68).
 * 무엇을 받을지는 경로 표(`route-prefetch.ts`)가 정하고, 여기는 화면의 링크 주소를 표에서 찾기만 한다.
 * 하단 탭도 링크라 다른 탭의 첫 조회가 같이 받아진다. 화면이 링크를 더하면 따로 손대지 않아도 따라온다.
 * 화면 입구(`MemberGate`)가 들여보낸 회원일 때만 받는다 — 로그인 전에 부르면 401 이 난다.
 * 내 정보(A-5)는 스스로 부르지 않고 캐시만 읽는다(`enabled: false`, C-17 예외) — 받기 전 · 실패에는 아무것도 미리 받지 않는다.
 * 링크는 조회가 끝난 뒤에야 그려지기도 해서(현황 카드) 화면이 바뀔 때마다 다시 찾는다. 한 프레임에 한 번만 찾고,
 * 한 번 받은 조회는 다시 부르지 않는다(`prefetchOnce`). 안 보는 조회는 5분 뒤 캐시에서 지워져 다시 받는데,
 * 탈퇴를 보냈으면 받지 않는다 — 로그인이 지워진 뒤라 완료 화면 대신 로그인 화면으로 끌려간다(`isWithdrawingMember`).
 */
import { useEffect } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import {
  isWithdrawingMember,
  memberQueries,
} from '@/features/member/member-queries';
import {
  prefetchesForHref,
  prefetchOnce,
} from '@/features/navigation/route-prefetch';

/** 이 서비스 안으로 가는 링크 */
const INTERNAL_LINK = 'a[href^="/"]';

export function RoutePrefetcher() {
  const queryClient = useQueryClient();
  const { data: me } = useQuery({ ...memberQueries.me(), enabled: false });
  const isMember = me !== undefined && !me.termsAgreementRequired;

  useEffect(() => {
    if (!isMember) return;
    let frame = 0;
    // 미리 받다 실패한 조회 — 이 회원으로 있는 동안 다시 미리 받지 않는다. 화면에 들어가면 화면이 직접 받는다
    const failed = new Set<string>();
    const prefetchLinked = () => {
      frame = 0;
      if (isWithdrawingMember(queryClient)) return;
      for (const link of document.querySelectorAll(INTERNAL_LINK)) {
        const href = link.getAttribute('href');
        if (href === null) continue;
        for (const prefetch of prefetchesForHref(href))
          prefetchOnce(queryClient, prefetch, failed);
      }
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(prefetchLinked);
    };
    schedule();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributeFilter: ['href'],
    });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [isMember, queryClient]);

  return null;
}
