// 잡으려는 실패: `<dialog>` 가 아닌 것(공용 `Menu`)을 연 채 휴대폰 뒤로 가기를 누르면 메뉴가 아니라 페이지가 넘어가는 것,
// 메뉴를 바깥 눌러 닫은 뒤 쌓은 칸이 남아 뒤로 가기를 한 번 더 눌러야 페이지가 넘어가는 것,
// 메뉴 → 창 · 창 → 메뉴로 넘어갈 때 앞 것이 걷는 뒤로 가기를 다음 것이 받아 바로 닫히는 것(열린 메뉴를 세지 않음),
// 메뉴가 열린 채 화면째 사라졌는데 칸을 걷어 그 이동이 취소되는 것
// 창 · 시트 쪽 규칙(창 → 창 · leaveModalHistory · 엄격 모드)은 `useModalDialog.test.tsx` 가 본다
import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Dialog } from '@/components/dialog/Dialog';
import { useModalHistory } from '@/components/dialog/useModalHistory';
import { Menu } from '@/components/menu/Menu';
import { MenuItem } from '@/components/menu/MenuItem';

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  // 앞 시험이 남긴 앞으로 가기 칸을 잘라, 지금 칸이 맨 끝(index = length - 1)이 되게 한다
  window.history.pushState(null, '', '/collection/items/7');
});

const onMenuBack = vi.fn();
const onDialogChange = vi.fn();

afterEach(() => {
  vi.restoreAllMocks();
  onMenuBack.mockReset();
  onDialogChange.mockReset();
});

interface MenuAndDialogProps {
  menu: boolean;
  dialog?: boolean;
}

/** 쓰는 쪽 모양 — 메뉴는 열려 있을 때만 그리고 기록 칸을 걸며, 같은 화면에 확인 창이 있다 */
function MenuAndDialog({ menu, dialog = false }: MenuAndDialogProps) {
  useModalHistory(menu, onMenuBack);
  return (
    <>
      {menu && (
        <Menu aria-label="더보기">
          <MenuItem>저장물 삭제</MenuItem>
        </Menu>
      )}
      <Dialog
        open={dialog}
        onOpenChange={onDialogChange}
        title="확인 창"
        actions={null}
      >
        내용
      </Dialog>
    </>
  );
}

/** jsdom 의 history.back() 도 비동기다 — popstate 가 올 때까지 기다린다 */
function waitForPopState() {
  return new Promise<void>((resolve) => {
    window.addEventListener('popstate', () => resolve(), { once: true });
  });
}

/** 마이크로태스크 · 비동기 뒤로 가기가 다 끝나도록 한 틱 넘긴다 */
async function flush() {
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
}

function isModalEntry() {
  const state: unknown = window.history.state;
  return typeof state === 'object' && state !== null && 'modalDialog' in state;
}

describe('useModalHistory — `<dialog>` 가 아닌 메뉴', () => {
  it('메뉴를 열면 주소는 그대로 기록에 한 칸을 쌓고, 뒤로 가기가 오면 닫기를 알린다', async () => {
    const baseLength = window.history.length;
    const { rerender } = render(<MenuAndDialog menu={false} />);

    rerender(<MenuAndDialog menu />);
    expect(window.history.length).toBe(baseLength + 1);

    const popped = waitForPopState();
    window.history.back();
    await act(() => popped);

    expect(onMenuBack).toHaveBeenCalledOnce();
    expect(window.location.pathname).toBe('/collection/items/7');
  });

  it('바깥 · Esc · ⋯ 로 메뉴를 닫으면 쌓아 둔 칸을 걷는다', async () => {
    const { rerender } = render(<MenuAndDialog menu={false} />);
    rerender(<MenuAndDialog menu />);

    const popped = waitForPopState();
    rerender(<MenuAndDialog menu={false} />);
    await act(() => popped);

    expect(isModalEntry()).toBe(false);
    expect(onMenuBack).not.toHaveBeenCalled();
  });

  it('메뉴 → 창: 메뉴를 닫으며 확인 창을 열면 칸을 넘겨주고, 뒤로 가기 한 번에 창만 닫힌다', async () => {
    const baseLength = window.history.length;
    const back = vi.spyOn(window.history, 'back');
    const { rerender } = render(<MenuAndDialog menu={false} />);
    rerender(<MenuAndDialog menu />);

    rerender(<MenuAndDialog menu={false} dialog />);
    await flush();

    expect(back).not.toHaveBeenCalled();
    expect(onDialogChange).not.toHaveBeenCalled();
    expect(window.history.length).toBe(baseLength + 1);

    const popped = waitForPopState();
    window.history.back();
    await act(() => popped);
    expect(onDialogChange).toHaveBeenCalledWith(false);
    expect(onMenuBack).not.toHaveBeenCalled();
    expect(isModalEntry()).toBe(false);
  });

  it('창 → 메뉴: 창을 닫으며 메뉴를 열면 열린 메뉴에 칸을 넘겨준다', async () => {
    const baseLength = window.history.length;
    const back = vi.spyOn(window.history, 'back');
    const { rerender } = render(<MenuAndDialog menu={false} />);
    rerender(<MenuAndDialog menu={false} dialog />);

    rerender(<MenuAndDialog menu dialog={false} />);
    await flush();

    expect(back).not.toHaveBeenCalled();
    expect(onMenuBack).not.toHaveBeenCalled();
    expect(window.history.length).toBe(baseLength + 1);
  });

  it('메뉴가 열린 채 화면째 사라지면 칸을 걷지 않는다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const { rerender, unmount } = render(<MenuAndDialog menu={false} />);
    rerender(<MenuAndDialog menu />);

    unmount();
    await flush();

    expect(back).not.toHaveBeenCalled();
  });
});
