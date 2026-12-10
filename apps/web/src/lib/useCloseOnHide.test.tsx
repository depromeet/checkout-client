// 잡으려는 실패: 토스트가 떠 있는 화면을 숨겼다(다른 화면으로 이동) 다시 보여 주면 토스트가 다시 떠 있는 것(#170).
// Next 는 cacheComponents 에서 화면을 React <Activity> 로 숨기므로 같은 방식으로 숨겼다 보여 준다
import { Activity, useState } from 'react';

import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useCloseOnHide } from '@/lib/useCloseOnHide';

function ToastScreen() {
  const [toast, setToast] = useState<string | null>(null);
  useCloseOnHide(() => setToast(null));
  return (
    <>
      <button type="button" onClick={() => setToast('링크를 담았어요.')}>
        담기
      </button>
      {toast === null ? null : <p role="status">{toast}</p>}
    </>
  );
}

function renderScreen() {
  const view = render(
    <Activity mode="visible">
      <ToastScreen />
    </Activity>,
  );
  const show = (mode: 'visible' | 'hidden') =>
    view.rerender(
      <Activity mode={mode}>
        <ToastScreen />
      </Activity>,
    );
  return { show };
}

describe('useCloseOnHide', () => {
  it('화면이 숨겨지면 닫아, 다시 보여도 토스트가 없다', () => {
    const { show } = renderScreen();
    act(() => screen.getByRole('button', { name: '담기' }).click());
    expect(screen.getByRole('status')).toHaveTextContent('링크를 담았어요.');

    show('hidden');
    show('visible');

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('숨기지 않으면 토스트는 그대로다', () => {
    const { show } = renderScreen();
    act(() => screen.getByRole('button', { name: '담기' }).click());

    show('visible');

    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
