// 잡으려는 실패: 창 · 시트가 열린 채 휴대폰 뒤로 가기를 누르면 창이 아니라 페이지가 넘어가는 것,
// 버튼으로 닫은 뒤 쌓은 칸이 남아 뒤로 가기를 한 번 더 눌러야 페이지가 넘어가는 것,
// 창 → 창으로 넘어갈 때 앞 창이 걷는 뒤로 가기를 다음 창이 받아 바로 닫히는 것,
// 창이 열린 채 화면을 옮길 때 쌓은 칸이 남거나, 열린 채 화면째 바뀌었는데 칸을 걷어 그 이동이 취소되는 것,
// 엄격 모드에서 처음부터 열린 창이 칸을 두 번 쌓는 것,
// 부모가 닫기를 막는 동안(담는 중) 뒤로 가기를 누르면 칸만 걷히거나, 브라우저가 창을 닫아 화면에서만 사라지는 것(#387),
// iOS 앱에서 창 · 시트가 열렸는데 왼쪽 끝을 밀 수 있거나, 닫은 뒤에도 막혀 있는 것,
// 앱에 열림 · 닫힘을 알리지 않거나, 아직 창이 남았는데 닫혔다고 알려 Android 뒤로 가기가 앱을 닫는 것(#431)
import { StrictMode, useState } from 'react';

import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toAppUserAgent } from '@checkout/shared';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';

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
  window.history.pushState(null, '', '/import');
});

afterEach(() => {
  vi.restoreAllMocks();
});

const onFirstChange = vi.fn();
const onSecondChange = vi.fn();

afterEach(() => {
  onFirstChange.mockReset();
  onSecondChange.mockReset();
});

interface SheetsProps {
  first: boolean;
  second?: boolean;
}

/** 같은 화면에 시트 두 개 — 창 → 창 흐름을 한 렌더에서 바꾼다 */
function Sheets({ first, second = false }: SheetsProps) {
  return (
    <>
      <BottomSheet
        open={first}
        onOpenChange={onFirstChange}
        handle
        aria-label="첫 창"
      >
        내용
      </BottomSheet>
      <BottomSheet
        open={second}
        onOpenChange={onSecondChange}
        handle
        aria-label="둘째 창"
      >
        내용
      </BottomSheet>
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

describe('useModalDialog — 뒤로 가기', () => {
  it('열면 주소는 그대로 기록에 한 칸을 쌓고, 뒤로 가기가 오면 닫기를 알린다', async () => {
    const baseLength = window.history.length;
    const { rerender } = render(<Sheets first={false} />);

    rerender(<Sheets first />);
    expect(window.history.length).toBe(baseLength + 1);
    expect(window.location.pathname).toBe('/import');

    const popped = waitForPopState();
    window.history.back();
    await act(() => popped);

    expect(onFirstChange).toHaveBeenCalledWith(false);
    expect(window.location.pathname).toBe('/import');
  });

  it('버튼 · Esc 로 닫히면 쌓아 둔 칸을 걷는다', async () => {
    const { rerender } = render(<Sheets first={false} />);
    rerender(<Sheets first />);

    const popped = waitForPopState();
    rerender(<Sheets first={false} />);
    await act(() => popped);

    expect(isModalEntry()).toBe(false);
    // 칸을 걷는 뒤로 가기를 자기 닫기로 다시 받지 않는다
    expect(onFirstChange).not.toHaveBeenCalled();
  });

  it('처음부터 닫힌 채 그려진 창은 칸을 걷지 않는다', async () => {
    const back = vi.spyOn(window.history, 'back');

    render(<Sheets first={false} />);
    await flush();

    expect(back).not.toHaveBeenCalled();
  });

  it('창 → 창: 앞 창을 닫으며 다음 창을 열면 칸을 걷지 않고 넘겨주어, 다음 창이 닫히지 않는다', async () => {
    const baseLength = window.history.length;
    const back = vi.spyOn(window.history, 'back');
    const { rerender } = render(<Sheets first={false} />);
    rerender(<Sheets first />);

    // 동의 안내 창 [다시 동의하기] — 한 상태 값이 안내 창을 닫고 다시 동의 창을 연다
    rerender(<Sheets first={false} second />);
    await flush();

    expect(back).not.toHaveBeenCalled();
    expect(onSecondChange).not.toHaveBeenCalled();
    expect(isModalEntry()).toBe(true);
    expect(window.history.length).toBe(baseLength + 1);

    // 넘겨받은 칸은 다음 창 몫이다 — 뒤로 가기 한 번에 다음 창이 닫히고 칸이 걷힌다
    const popped = waitForPopState();
    window.history.back();
    await act(() => popped);
    expect(onSecondChange).toHaveBeenCalledWith(false);
    expect(isModalEntry()).toBe(false);
  });

  it('창 → 창: 다음 창이 앞 창보다 먼저 그려져 있어도 칸은 하나다', async () => {
    const baseLength = window.history.length;
    const { rerender } = render(<Sheets first={false} />);
    rerender(<Sheets first={false} second />);

    rerender(<Sheets first second={false} />);
    await flush();

    expect(onFirstChange).not.toHaveBeenCalled();
    expect(window.history.length).toBe(baseLength + 1);
  });

  it('창 → 화면: leaveModalHistory 는 칸이 걷힌 뒤 옮기고, 열린 창은 닫힌다', async () => {
    const baseLength = window.history.length;
    const { rerender } = render(<Sheets first={false} />);
    rerender(<Sheets first />);

    const wasModalEntryAtNavigate: boolean[] = [];
    const navigate = vi.fn(() => {
      wasModalEntryAtNavigate.push(isModalEntry());
      window.history.pushState(null, '', '/collection/items/41');
    });
    const popped = waitForPopState();
    leaveModalHistory(navigate);
    await act(() => popped);

    expect(navigate).toHaveBeenCalledOnce();
    expect(wasModalEntryAtNavigate).toEqual([false]);
    expect(onFirstChange).toHaveBeenCalledWith(false);
    // 쌓은 칸은 옮긴 화면이 갈아 끼웠다 — 옮긴 화면에서 뒤로 가기 한 번에 앞 화면으로 간다
    expect(window.history.length).toBe(baseLength + 1);
  });

  it('창 → 화면: 열린 창이 없으면 바로 옮긴다', () => {
    const back = vi.spyOn(window.history, 'back');
    const navigate = vi.fn();

    leaveModalHistory(navigate);

    expect(navigate).toHaveBeenCalledOnce();
    expect(back).not.toHaveBeenCalled();
  });

  it('열린 채 다른 칸이 쌓였으면(라우터 이동) 닫혀도 그 이동을 되돌리지 않는다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const { rerender } = render(<Sheets first={false} />);
    rerender(<Sheets first />);

    window.history.pushState(null, '', '/mypage');
    rerender(<Sheets first={false} />);
    await flush();

    expect(back).not.toHaveBeenCalled();
  });

  it('열린 채 화면째 사라지면(탈퇴 완료 화면) 칸을 걷지 않는다', async () => {
    const back = vi.spyOn(window.history, 'back');
    const { rerender, unmount } = render(<Sheets first={false} />);
    rerender(<Sheets first />);

    unmount();
    await flush();

    expect(back).not.toHaveBeenCalled();
  });

  it('엄격 모드에서 처음부터 열린 창도 칸은 하나만 쌓고, 닫으면 다 걷힌다', async () => {
    const baseLength = window.history.length;
    const pushState = vi.spyOn(window.history, 'pushState');
    const { rerender } = render(
      <StrictMode>
        <Sheets first />
      </StrictMode>,
    );

    expect(pushState).toHaveBeenCalledOnce();
    expect(window.history.length).toBe(baseLength + 1);

    const popped = waitForPopState();
    rerender(
      <StrictMode>
        <Sheets first={false} />
      </StrictMode>,
    );
    await act(() => popped);

    expect(isModalEntry()).toBe(false);
  });
});

interface LockableSheetProps {
  isLocked: boolean;
}

/** 쓰는 쪽 모양 — 처리 중(`isLocked`)에는 닫기를 무시한다(`SaveLinkSheet` · `WithdrawForm`) */
function LockableSheet({ isLocked }: LockableSheetProps) {
  const [open, setOpen] = useState(true);
  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => {
        if (!next && isLocked) return;
        setOpen(next);
      }}
      handle
      aria-label="잠기는 창"
    >
      내용
    </BottomSheet>
  );
}

async function goBack() {
  const popped = waitForPopState();
  window.history.back();
  await act(() => popped);
  await flush();
}

describe('useModalDialog — 부모가 닫기를 막는 동안', () => {
  it('뒤로 가기를 거듭 눌러도 창과 칸이 남고, 풀린 뒤 뒤로 가기 한 번에 창만 닫힌다', async () => {
    const baseLength = window.history.length;
    const { rerender } = render(<LockableSheet isLocked />);
    const pushState = vi.spyOn(window.history, 'pushState');

    await goBack();
    await goBack();
    expect(screen.getByRole('dialog', { name: '잠기는 창' })).toBeVisible();
    expect(isModalEntry()).toBe(true);
    expect(window.history.length).toBe(baseLength + 1);
    // 누르지 않고 새로 쌓은 칸은 Chromium 이 건너뛰어 앱이 닫힌다 — 걷힌 칸으로 되돌아가야 한다
    expect(pushState).not.toHaveBeenCalled();

    rerender(<LockableSheet isLocked={false} />);
    await goBack();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(isModalEntry()).toBe(false);
    expect(window.location.pathname).toBe('/import');
  });

  it('걷힌 칸으로 되돌아가는 사이 창이 닫히면 돌아온 칸을 걷는다', async () => {
    const { rerender } = render(<Sheets first />);
    const forward = window.history.forward.bind(window.history);
    vi.spyOn(window.history, 'forward').mockImplementation(() => {
      forward();
      rerender(<Sheets first={false} />);
    });

    await goBack();
    await flush();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(isModalEntry()).toBe(false);
  });

  it('브라우저가 창을 닫아 버리면 다시 연다', async () => {
    render(<LockableSheet isLocked />);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog');

    dialog.open = false;
    fireEvent(dialog, new Event('close'));
    await flush();

    expect(dialog.open).toBe(true);
    expect(isModalEntry()).toBe(true);
  });

  it('막지 않는 창은 브라우저가 닫으면 닫힌 채 칸을 걷는다', async () => {
    render(<LockableSheet isLocked={false} />);
    const dialog = screen.getByRole<HTMLDialogElement>('dialog');

    dialog.open = false;
    fireEvent(dialog, new Event('close'));
    await flush();

    expect(dialog.open).toBe(false);
    expect(isModalEntry()).toBe(false);
  });

  it('막힌 채 뒤로 가기로 주소가 바뀌면 옮긴 화면에 칸을 쌓지 않는다', async () => {
    render(<LockableSheet isLocked />);
    const popped = waitForPopState();
    window.addEventListener(
      'popstate',
      () => window.history.replaceState(null, '', '/chat'),
      { once: true },
    );
    window.history.back();
    await act(() => popped);
    await flush();

    expect(window.location.pathname).toBe('/chat');
    expect(isModalEntry()).toBe(false);
  });
});

describe('useModalDialog — iOS 앱의 밀어서 뒤로 가기', () => {
  /** 왼쪽 끝에 손가락을 댄다. 화면이 그 터치를 막았는지 돌려준다 */
  function touchLeftEdge() {
    const event = new Event('touchstart', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'touches', { value: [{ clientX: 0 }] });
    document.body.dispatchEvent(event);
    return event.defaultPrevented;
  }

  it('창이 열려 있는 동안만 막는다', async () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
      `Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) ${toAppUserAgent('1.1.0')}`,
    );
    const { rerender } = render(<Sheets first={false} />);
    expect(touchLeftEdge()).toBe(false);

    rerender(<Sheets first />);
    expect(touchLeftEdge()).toBe(true);

    rerender(<Sheets first={false} />);
    await flush();
    expect(touchLeftEdge()).toBe(false);
  });
});

describe('useModalDialog — 앱에 열림 · 닫힘 알리기', () => {
  const postMessage = vi.fn();

  beforeEach(() => {
    postMessage.mockReset();
    Reflect.set(window, 'ReactNativeWebView', { postMessage });
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'ReactNativeWebView');
  });

  function lastMessage(): unknown {
    const messages = postMessage.mock.calls.map(([message]) => message);
    return messages[messages.length - 1];
  }

  it('열면 열렸다고, 닫으면 닫혔다고 알린다', async () => {
    const { rerender } = render(<Sheets first />);
    expect(lastMessage()).toBe('{"type":"MODAL_OPENED"}');

    rerender(<Sheets first={false} />);
    await flush();
    expect(lastMessage()).toBe('{"type":"MODAL_CLOSED"}');
  });

  it('창 둘 중 하나만 닫으면 닫혔다고 알리지 않는다', async () => {
    const { rerender } = render(<Sheets first second />);
    rerender(<Sheets first second={false} />);
    await flush();
    expect(postMessage).not.toHaveBeenCalledWith('{"type":"MODAL_CLOSED"}');
  });

  it('창에서 창으로 넘어가면 마지막에 열린 것으로 남는다', async () => {
    const { rerender } = render(<Sheets first />);
    rerender(<Sheets first={false} second />);
    await flush();
    expect(lastMessage()).toBe('{"type":"MODAL_OPENED"}');
  });

  it('뒤로 가기를 눌러도 처리 중이라 그대로면 닫혔다고 알리지 않는다', async () => {
    render(<LockableSheet isLocked />);
    await goBack();
    expect(postMessage).not.toHaveBeenCalledWith('{"type":"MODAL_CLOSED"}');
  });

  it('열린 채 문서를 떠나면 닫혔다고 알린다', () => {
    render(<Sheets first />);
    window.dispatchEvent(new Event('pagehide'));
    expect(lastMessage()).toBe('{"type":"MODAL_CLOSED"}');
  });
});
