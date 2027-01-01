'use client';

/**
 * 앱으로 돌아오면(`APP_ACTIVE`) 공유 시트가 바꿀 수 있는 값을 낡은 것으로 둔다(#519) — 시트는 웹뷰 밖에서 담고 동의해 웹이 모르고,
 * 받은 지 60초가 안 된 값은 화면을 새로 열어도 다시 받지 않는다. 떠 있는 화면은 바로, 나머지는 그 화면을 열 때 받는다.
 * 상세 · 카테고리는 시트가 바꾸지 않아 뺀다.
 * Android 는 시트가 뜰 때도 이 신호가 온다(결정 기록 0027) — 담기 전 값을 한 번 더 받을 뿐이고, 담은 뒤 돌아올 때 다시 온다.
 * iPhone 은 화면이 다시 보이면 조회가 먼저 새로 받고 약 0.4초 뒤 이 신호가 온다 — 방금 받은 값은 건너뛴다(`JUST_FETCHED_MS`).
 * 탈퇴를 보냈으면 아무것도 받지 않는다(`isWithdrawingMember`). 브라우저에서는 신호가 오지 않는다.
 */
import { useEffect } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import {
  isWithdrawingMember,
  memberQueries,
} from '@/features/member/member-queries';
import { subscribeAppMessages } from '@/lib/app-bridge';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';

/** 공유 시트에서 담기 · 동의가 바꾸는 조회 */
const CHANGED_KEYS = [
  collectionKeys.summary,
  collectionKeys.lists,
  collectionKeys.attentions,
  importKeys.limits,
  memberQueries.termsAgreements().queryKey,
  memberQueries.me().queryKey,
];

/** 이 시간 안에 받은 값은 앱으로 돌아오며 이미 새로 받은 값으로 본다 */
const JUST_FETCHED_MS = 1000;

export function AppReturnRefresher() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      subscribeAppMessages((message) => {
        if (message.type !== 'APP_ACTIVE' || isWithdrawingMember(queryClient))
          return;
        for (const queryKey of CHANGED_KEYS)
          void queryClient.invalidateQueries({
            queryKey,
            predicate: ({ state }) =>
              Date.now() - state.dataUpdatedAt > JUST_FETCHED_MS,
          });
      }),
    [queryClient],
  );

  return null;
}
