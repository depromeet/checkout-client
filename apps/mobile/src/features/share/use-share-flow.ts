import { useEffect, useReducer, useRef } from 'react';

import type { InitialProps } from 'expo-share-extension';

import {
  getImportLimits,
  getMyInfo,
  saveItem,
} from '@/features/share/share-api';
import { close, openHostApp } from '@/features/share/share-host';
import {
  agreementBlockOf,
  INITIAL_SHARE_STATE,
  type OpenCheck,
  pickSharedLink,
  type ShareEvent,
  shareReducer,
  toSaveErrorKind,
} from '@/features/share/utils';
import { prepareAppSession } from '@/lib/app-session/app-session';
import { AppSessionEndedError } from '@/lib/app-session/app-session-error';

/**
 * 확장에서 앱을 열 때 넘기는 경로 — 앱 첫 화면(`checkoutapp:///`).
 * 빈 문자열을 넘기면 확장이 죽는다: expo-share-extension 6.0.0-beta 의 Swift 쪽이 경로를 `?` 로 나눠 `[0]` 을 꺼내는데,
 * Swift 는 빈 문자열을 나누면 빈 배열을 돌려준다(Index out of range, 12/17 시뮬레이터 크래시 기록).
 */
const HOST_APP_PATH = '/';

function isSessionEnded(result: PromiseSettledResult<unknown>) {
  return (
    result.status === 'rejected' &&
    result.reason instanceof AppSessionEndedError
  );
}

/**
 * 열 때 한 번 확인한다 — 링크가 있는지, 앱 세션이 살아 있는지, 오늘 한도(I-4)와 회원 상태(A-5).
 * 세션을 먼저 맞춘 뒤(만료면 재발급) 두 API 를 같이 불러 기다리는 시간을 줄인다.
 * 한도 · 내 정보를 못 받아도(연결 끊김 등) 담기 영역은 연다 — 저장할 때 서버가 다시 판정한다(웹과 같다).
 */
async function checkOnOpen(
  props: Pick<InitialProps, 'url' | 'text'>,
): Promise<OpenCheck> {
  const link = pickSharedLink(props);
  if (link === null)
    return { link, sessionEnded: false, me: null, saveLimit: null };

  const [session] = await Promise.allSettled([prepareAppSession()]);
  if (isSessionEnded(session))
    return { link, sessionEnded: true, me: null, saveLimit: null };

  const [limits, me] = await Promise.allSettled([
    getImportLimits(),
    getMyInfo(),
  ]);
  return {
    link,
    sessionEnded: isSessionEnded(limits) || isSessionEnded(me),
    me: me.status === 'fulfilled' ? me.value : null,
    saveLimit: limits.status === 'fulfilled' ? limits.value.save : null,
  };
}

/** 저장 실패를 화면 상태로 — 403 이면 내 정보를 다시 받아 가입 · 동의 중 무엇이 막았는지 가른다 */
async function toSaveFailedEvent(
  error: unknown,
): Promise<Extract<ShareEvent, { type: 'saveFailed' }>> {
  const kind = toSaveErrorKind(error);
  if (kind !== 'agreementRequired') return { type: 'saveFailed', kind };
  const me = await getMyInfo().catch(() => null);
  return { type: 'saveFailed', kind: agreementBlockOf(me) };
}

/**
 * 공유 시트의 흐름을 화면에 잇는다 — 상태와 할 수 있는 일만 주고, 무엇을 어떻게 그릴지는 화면이 정한다.
 * - `save(memo)`: 담기 영역에서만 보낸다. 보내는 중에 또 불러도 한 번만 보낸다
 * - `recheck()`: 막힌 상태에서 세션을 넣은 뒤 다시 확인한다(dev 빌드의 시험용 세션 넣기)
 * - `openApp()`: CheckOut 앱을 연다 — 로그인 · 가입 · 다시 동의는 앱에서 한다
 * - `close()`: 공유 시트를 닫는다
 */
export function useShareFlow(initialProps: InitialProps) {
  const [state, dispatch] = useReducer(shareReducer, INITIAL_SHARE_STATE);
  const savingRef = useRef(false);
  const { url, text } = initialProps;

  // 열 때 확인 — 확장은 React Query 없이 요청 세 개만 보내서(메모리 한도) 그리기 뒤 한 번 시작한다(C-18 예외, PR 리뷰 포인트)
  useEffect(() => {
    let active = true;
    void checkOnOpen({ url, text }).then((check) => {
      if (active) dispatch({ type: 'opened', check });
    });
    return () => {
      active = false;
    };
  }, [url, text]);

  const recheck = () => {
    dispatch({ type: 'checkStarted' });
    void checkOnOpen({ url, text }).then((check) =>
      dispatch({ type: 'opened', check }),
    );
  };

  const save = (memo: string) => {
    if (state.kind !== 'ready' || savingRef.current) return;
    savingRef.current = true;
    dispatch({ type: 'saveRequested', memo });
    saveItem({ url: state.form.link.value, memo })
      .then((result) => dispatch({ type: 'saveSucceeded', result }))
      .catch(async (error: unknown) => dispatch(await toSaveFailedEvent(error)))
      .finally(() => {
        savingRef.current = false;
      });
  };

  return {
    state,
    save,
    recheck,
    openApp: () => openHostApp(HOST_APP_PATH),
    close,
  };
}
