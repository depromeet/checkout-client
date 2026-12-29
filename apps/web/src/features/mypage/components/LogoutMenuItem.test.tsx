// 잡으려는 실패: 로그아웃 확인 창의 안내 문구가 창 설명으로 읽히지 않는 것, [로그아웃]이 이 기기 로그인을 지우지 않거나
// 끝나도 로그인 화면으로 가지 않거나 창이 쌓은 기록 칸을 남긴 채 가는 것, 보내는 사이 다시 눌리는 것, 실패했는데 창 안에 알리지 않거나 로그인 화면으로 가는 것, 취소가 로그아웃하는 것,
// 보내는 중 Esc 로 닫은 뒤 도착한 실패가 다음에 연 창에 처음부터 떠 있는 것,
// 앱 웹뷰에서 웹은 로그아웃됐는데(성공 · 라우트가 답한 실패) 앱에 LOGOUT 이 안 가거나, 라우트에 못 닿았는데(웹 로그인이 남음) 앱 세션만 끊는 것.
// 우리 로그아웃 라우트(/auth/logout) 요청과 화면 이동만 바꿔치기한다 — 로그아웃을 어디서 부르든(세션 함수 · 뮤테이션 훅) 같은 동작을 본다
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LogoutMenuItem } from '@/features/mypage/components/LogoutMenuItem';
import { getAccessToken, setAccessToken } from '@/lib/api/access-token';

const fetchMock = vi.fn<typeof fetch>();
const assignMock = vi.fn();

function renderItem() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LogoutMenuItem />
    </QueryClientProvider>,
  );
}

async function openAndLogout(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: '로그아웃' }));
  const dialog = screen.getByRole('dialog', { name: '로그아웃할까요?' });
  await user.click(within(dialog).getByRole('button', { name: '로그아웃' }));
  return dialog;
}

// jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', { ...window.location, assign: assignMock });
  setAccessToken('token');
});

afterEach(() => {
  Reflect.deleteProperty(window, 'ReactNativeWebView');
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  assignMock.mockReset();
  window.localStorage.clear();
});

describe('LogoutMenuItem', () => {
  it('확인 창의 안내 문구가 창 설명으로 읽힌다', async () => {
    const user = userEvent.setup();
    renderItem();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));

    expect(
      screen.getByRole('dialog', { name: '로그아웃할까요?' }),
    ).toHaveAccessibleDescription(
      '다시 로그인하면 저장한 정보와 대화를 그대로 볼 수 있어요.',
    );
  });

  it('[로그아웃]은 이 기기 로그인을 지우고 기록 칸을 걷은 뒤 로그인 화면으로 간다 — 보내는 사이 버튼은 잠긴다', async () => {
    let finishLogout = (_response: Response) => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        finishLogout = resolve;
      }),
    );
    const user = userEvent.setup();
    renderItem();

    const dialog = await openAndLogout(user);
    for (const name of ['취소', '로그아웃'])
      expect(within(dialog).getByRole('button', { name })).toBeDisabled();
    finishLogout(new Response(null, { status: 204 }));

    // 창이 쌓은 기록 칸이 걷힌 뒤(비동기 뒤로 가기) 간다
    await vi.waitFor(() => expect(assignMock).toHaveBeenCalledWith('/login'));
    expect(window.history.state).not.toEqual(
      expect.objectContaining({ modalDialog: true }),
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/logout',
      expect.objectContaining({ method: 'POST' }),
    );
    expect(getAccessToken()).toBeNull();
  });

  it('실패하면 로그인 화면으로 가지 않고 창 안에 알린다 — 다시 누를 수 있다', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ code: 'X', message: '실패했어요.' }), {
        status: 502,
      }),
    );
    const user = userEvent.setup();
    renderItem();

    const dialog = await openAndLogout(user);

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      '실패했어요.',
    );
    expect(assignMock).not.toHaveBeenCalled();
    expect(
      within(dialog).getByRole('button', { name: '로그아웃' }),
    ).toBeEnabled();
  });

  it('[취소]는 로그아웃하지 않고 창을 닫는다', async () => {
    const user = userEvent.setup();
    renderItem();

    await user.click(screen.getByRole('button', { name: '로그아웃' }));
    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(
      screen.queryByRole('dialog', { name: '로그아웃할까요?' }),
    ).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('보내는 중 Esc 로 닫은 뒤 실패가 와도, 다시 연 창에는 지난 실패 문구가 없다', async () => {
    let failLogout = (_response: Response) => {};
    fetchMock.mockReturnValueOnce(
      new Promise((resolve) => {
        failLogout = resolve;
      }),
    );
    const user = userEvent.setup();
    renderItem();

    const dialog = await openAndLogout(user);
    // Esc 는 dialog 의 cancel 이벤트로 온다
    fireEvent(dialog, new Event('cancel', { cancelable: true }));
    failLogout(
      new Response(JSON.stringify({ code: 'X', message: '실패했어요.' }), {
        status: 502,
      }),
    );
    await vi.waitFor(() => expect(getAccessToken()).toBeNull());

    await user.click(screen.getByRole('button', { name: '로그아웃' }));

    expect(
      within(
        screen.getByRole('dialog', { name: '로그아웃할까요?' }),
      ).queryByRole('alert'),
    ).not.toBeInTheDocument();
  });

  describe('앱 웹뷰면 앱에 LOGOUT 을 알린다', () => {
    const postMessage = vi.fn();
    beforeEach(() => {
      postMessage.mockReset();
      Reflect.set(window, 'ReactNativeWebView', { postMessage });
    });

    it('성공하면 알린다', async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
      const user = userEvent.setup();
      renderItem();

      await openAndLogout(user);

      await vi.waitFor(() =>
        expect(postMessage).toHaveBeenCalledWith('{"type":"LOGOUT"}'),
      );
    });

    it('라우트가 답한 실패(서버 호출 실패)도 알린다 — 라우트가 쿠키를 이미 지웠다', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(JSON.stringify({ code: 'X', message: '실패했어요.' }), {
          status: 502,
        }),
      );
      const user = userEvent.setup();
      renderItem();

      const dialog = await openAndLogout(user);

      await within(dialog).findByRole('alert');
      expect(postMessage).toHaveBeenCalledWith('{"type":"LOGOUT"}');
    });

    it('출처 거절(403)은 알리지 않는다 — 라우트가 쿠키를 지우기 전에 돌아갔다', async () => {
      fetchMock.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: 'AUTH_FORBIDDEN_ORIGIN',
            message: '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요.',
          }),
          { status: 403 },
        ),
      );
      const user = userEvent.setup();
      renderItem();

      const dialog = await openAndLogout(user);

      await within(dialog).findByRole('alert');
      expect(postMessage).not.toHaveBeenCalledWith('{"type":"LOGOUT"}');
    });

    it('라우트에 못 닿은 실패(네트워크)는 알리지 않는다 — 웹 로그인이 남아 있을 수 있다', async () => {
      fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
      const user = userEvent.setup();
      renderItem();

      const dialog = await openAndLogout(user);

      await within(dialog).findByRole('alert');
      expect(postMessage).not.toHaveBeenCalledWith('{"type":"LOGOUT"}');
    });
  });
});
