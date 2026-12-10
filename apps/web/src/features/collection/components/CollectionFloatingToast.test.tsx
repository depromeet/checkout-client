// 잡으려는 실패: 숨은(크기 0) 하단 고정 요소를 윗변 0 으로 재어 토스트를 화면 위로 밀어내는 것,
// 하단 탭이 포커스로 숨었다 나타나도 기준선을 다시 재지 않는 것
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CollectionFloatingToast } from '@/features/collection/components/CollectionFloatingToast';

const BAR_TOP = 700;
const BAR_HEIGHT = 56;
// 시안 Toast 공통 규칙 — 기준선에서 16 위
const TOAST_GAP = 16;

/** 하단 고정 요소를 붙인다 — jsdom 은 배치를 하지 않아 위치를 심는다 */
function addBottomBar(rect: () => { top: number; height: number }) {
  const bar = document.createElement('div');
  bar.setAttribute('data-bottom-bar', '');
  vi.spyOn(bar, 'getBoundingClientRect').mockImplementation(() =>
    DOMRect.fromRect({ y: rect().top, height: rect().height }),
  );
  document.body.append(bar);
}

const HIDDEN = { top: 0, height: 0 };
const VISIBLE = { top: BAR_TOP, height: BAR_HEIGHT };

async function renderToast() {
  render(
    <CollectionFloatingToast onDone={() => undefined}>
      <p role="status">알림</p>
    </CollectionFloatingToast>,
  );
  // 처음 재기는 다음 프레임에 한다
  await act(() => new Promise(requestAnimationFrame));
  const toast = screen.getByRole('status').parentElement;
  if (toast === null) throw new Error('토스트 자리가 없다');
  return toast;
}

afterEach(() => {
  document.querySelectorAll('[data-bottom-bar]').forEach((bar) => bar.remove());
});

describe('CollectionFloatingToast', () => {
  it('숨은 고정 요소는 빼고 보이는 고정 요소 위 16 에 뜬다', async () => {
    addBottomBar(() => HIDDEN);
    addBottomBar(() => VISIBLE);

    const toast = await renderToast();

    expect(toast.style.bottom).toBe(
      `${window.innerHeight - BAR_TOP + TOAST_GAP}px`,
    );
  });

  it('고정 요소가 모두 숨었으면 안전 영역 위 16 에 뜬다', async () => {
    addBottomBar(() => HIDDEN);

    const toast = await renderToast();

    expect(toast.style.bottom).toBe('calc(16px + env(safe-area-inset-bottom))');
  });

  it('포커스가 빠져 하단 탭이 다시 보이면 그 위로 옮긴다', async () => {
    let barRect = HIDDEN;
    addBottomBar(() => barRect);
    const toast = await renderToast();

    barRect = VISIBLE;
    fireEvent.focusOut(document.body);

    expect(toast.style.bottom).toBe(
      `${window.innerHeight - BAR_TOP + TOAST_GAP}px`,
    );
  });
});
