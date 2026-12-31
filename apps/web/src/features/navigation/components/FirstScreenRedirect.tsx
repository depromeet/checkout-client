'use client';

/**
 * 첫 화면(`/`) — 저장물이 있으면 채팅, 하나도 없으면 컬렉션으로 보낸다(PRD COMMON-06, #461). 어디로 보낼지는 `toFirstScreen` 이 정한다.
 * 액세스 토큰이 브라우저에만 있어(결정 기록 0011) 서버가 못 가른다 — 채팅 화면 불러오기(C-1)를 여기서 받아 가른다.
 * 받은 대화는 캐시에 남아 채팅 화면이 다시 부르지 않고 바로 그린다.
 * C-17 예외: 실패를 경계에 넘기지 않고 컬렉션으로 보낸다 — 이 주소에는 하단 탭이 없어 실패 화면에 막히면 나갈 곳이 없고,
 *   컬렉션은 저장물이 있든 없든 쓸 수 있다. 그래서 `useSuspenseInfiniteQuery` 대신 `useInfiniteQuery` 로 받는다. 받기 전에는 로딩을 보인다.
 * C-18 예외: 보낼 곳은 조회 결과로 정해져 핸들러 · 서버에 둘 수 없다(`MemberGate` 와 같다). 다만 그리는 도중 `redirect` 하지 않고 효과에서 옮긴다 —
 *   `redirect` 는 갈 화면이 준비될 때까지 아무것도 그리지 않아 빈 화면이 보였다(#477). 효과에서 옮기면 그동안 로딩이 남는다.
 */
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';

import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { chatQueries } from '@/features/chat/chat-queries';
import { toChatView } from '@/features/chat/utils';
import { toFirstScreen } from '@/features/navigation/utils';
import { ROUTES } from '@/lib/routes';

export function FirstScreenRedirect() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, error, isFetching } = useInfiniteQuery({
    ...chatQueries.current(),
    select: toChatView,
  });

  // 갈 화면을 대화와 함께 받아 두어 로딩이 보이는 시간을 줄인다
  useEffect(() => {
    router.prefetch(ROUTES.chat);
    router.prefetch(ROUTES.collection);
  }, [router]);

  // 실패를 캐시에 남기고 떠나면 채팅 탭을 처음 눌렀을 때 다시 받지 않고 곧바로 실패 화면이 뜬다(`prefetchOnce` 와 같은 이유)
  useEffect(
    () => () => {
      const { queryKey } = chatQueries.current();
      const state = queryClient.getQueryState(queryKey);
      if (state !== undefined && state.status === 'error')
        queryClient.removeQueries({ queryKey, exact: true });
    },
    [queryClient],
  );

  const firstScreen = toFirstScreen({
    hasSavedItems: data === undefined ? null : data.latest.hasSavedItems,
    error,
    isFetching,
  });

  useEffect(() => {
    if (firstScreen !== null) router.replace(firstScreen);
  }, [firstScreen, router]);

  return <LoadingStatus />;
}
