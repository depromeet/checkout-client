import { useEffect, useReducer, useRef } from 'react';

import {
  agreeToAiTransfer,
  checkOnOpen,
  resolveSaveFailure,
  saveItem,
} from '@/features/share/share-api';
import { openHostApp } from '@/features/share/share-host';
import {
  INITIAL_SHARE_STATE,
  pickSharedLink,
  shareAppPath,
  type SharedContent,
  shareReducer,
} from '@/features/share/utils';

/**
 * 공유 시트의 흐름을 화면에 잇는다 — 상태와 할 수 있는 일만 주고, 무엇을 어떻게 그릴지는 화면이 정한다.
 * - `save(url, memo)`: 담기 영역에서만 보낸다 — 공유받은 링크와 메모를 저장한다. 보내는 중에 또 불러도 한 번만 보낸다
 * - `agree()`: 동의 안내에서만 보낸다 — 외부 AI 전송에 다시 동의한다. [담기]를 누른 뒤 막혔던 것이면 이어서 그 메모로 저장한다
 * - `recheck()`: 막힌 상태에서 세션을 넣은 뒤 다시 확인한다(dev 빌드의 시험용 세션 넣기)
 * - `openApp()`: CheckOut 앱을 연다 — 로그인 · 가입 또는 이미 담은 링크 보기
 */
export function useShareFlow(initialProps: SharedContent) {
  const [state, dispatch] = useReducer(shareReducer, INITIAL_SHARE_STATE);
  // 저장 · 동의 요청은 한 번에 하나만 보낸다 — 다시 그리기 전에 두 번 눌러도 한 번이다
  const requestingRef = useRef(false);
  // 공유받은 값(주소 · 글 · 사파리 사전 처리 결과)에서 링크를 한 번 고른다 — 글자라 효과 의존성으로 그대로 쓴다
  const link = pickSharedLink(initialProps);

  // 열 때 확인 — 확장은 React Query 없이 요청 세 개만 보내서(메모리 한도) 그리기 뒤 한 번 시작한다(C-18 예외, PR 리뷰 포인트)
  useEffect(() => {
    let active = true;
    void checkOnOpen(link).then((check) => {
      if (active) dispatch({ type: 'opened', check });
    });
    return () => {
      active = false;
    };
  }, [link]);

  const recheck = () => {
    dispatch({ type: 'checkStarted' });
    void checkOnOpen(link).then((check) => dispatch({ type: 'opened', check }));
  };

  const requestSave = async (url: string, memo: string) => {
    try {
      const result = await saveItem({ url, memo });
      dispatch({ type: 'saveSucceeded', result });
    } catch (error) {
      dispatch({ type: 'saveFailed', kind: await resolveSaveFailure(error) });
    }
  };

  const save = async (url: string, memo: string) => {
    if (state.kind !== 'ready' || requestingRef.current) return;
    requestingRef.current = true;
    dispatch({ type: 'saveRequested', memo });
    await requestSave(url, memo);
    requestingRef.current = false;
  };

  const agree = async () => {
    if (state.kind !== 'consentRequired' || requestingRef.current) return;
    const { form, pendingMemo } = state;
    requestingRef.current = true;
    dispatch({ type: 'consentSubmitted' });
    const result = await agreeToAiTransfer();
    dispatch({ type: 'consentFinished', result });
    if (result === 'agreed' && pendingMemo !== null)
      await requestSave(form.link, pendingMemo);
    requestingRef.current = false;
  };

  return {
    state,
    save,
    agree,
    recheck,
    openApp: () => openHostApp(shareAppPath(state)),
  };
}
