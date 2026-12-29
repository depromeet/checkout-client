// 잡으려는 실패: 브라우저에서 온보딩이 뜸 · 끝까지 봤거나 건너뛰었는데 또 뜸 · 보다가 끈 것을 본 것으로 침 ·
// 로그인이 만료된 채 업데이트한 사람에게 뜸 ·
// 공유 시트로 들어왔는데 가로막음, 그 뒤 로그인 화면으로 돌아오면 뜸 · 뒤로 가기가 앞 장으로 가지 않음
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { OnboardingGate } from '@/features/onboarding/components/OnboardingGate';
import { clearAccessToken, setAccessToken } from '@/lib/api/access-token';

let search = '';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(search),
}));

const PAGE_WIDTH = 393;

function renderGate(isApp = true) {
  return render(
    <OnboardingGate isApp={isApp}>
      <p>로그인 화면</p>
    </OnboardingGate>,
  );
}

const queryLogin = () => screen.queryByText('로그인 화면');
const click = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));

beforeEach(() => {
  search = '';
  // jsdom 은 배치 · 스크롤을 하지 않는다 — 폭을 심고, 옮기면 자리를 바꾸고 알리는 흉내로 채운다
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(
    PAGE_WIDTH,
  );
  Element.prototype.scrollTo = vi.fn(function (
    this: Element,
    options?: ScrollToOptions | number,
  ) {
    if (typeof options !== 'object') return;
    this.scrollLeft = options.left ?? 0;
    this.dispatchEvent(new Event('scroll', { bubbles: true }));
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(Element.prototype, 'scrollTo');
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('OnboardingGate', () => {
  it('브라우저에서는 로그인 화면을 바로 보인다', () => {
    renderGate(false);
    expect(queryLogin()).toBeInTheDocument();
  });

  it('앱에서 처음이면 세 장을 넘긴 뒤 로그인 화면을 보이고, 다시 켜면 띄우지 않는다', async () => {
    const { unmount } = renderGate();
    expect(queryLogin()).not.toBeInTheDocument();

    await click('다음');
    await click('다음');
    expect(
      screen.queryByRole('button', { name: '건너뛰기' }),
    ).not.toBeInTheDocument();
    await click('시작하기');
    expect(queryLogin()).toBeInTheDocument();

    unmount();
    renderGate();
    expect(queryLogin()).toBeInTheDocument();
  });

  it('건너뛰어도 다시 띄우지 않는다', async () => {
    const { unmount } = renderGate();
    await click('건너뛰기');
    expect(queryLogin()).toBeInTheDocument();

    unmount();
    renderGate();
    expect(queryLogin()).toBeInTheDocument();
  });

  it('보다가 끄면 다음에 1장부터 다시 보인다', async () => {
    const { unmount } = renderGate();
    await click('다음');
    unmount();

    renderGate();
    expect(screen.getByRole('img', { name: '3장 중 1장' })).toBeInTheDocument();
  });

  it('뒤로 가면 한 장씩 앞으로 돌아간다', async () => {
    renderGate();
    await click('다음');
    await click('다음');

    act(() => window.history.back());
    // 걷힌 칸으로 되돌아온 뒤에도 2장에 머문다
    await waitFor(() =>
      expect(window.history.state).toMatchObject({ modalDialog: true }),
    );
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
    expect(screen.getByRole('img', { name: '3장 중 2장' })).toBeInTheDocument();

    act(() => window.history.back());
    await waitFor(() =>
      expect(
        screen.getByRole('img', { name: '3장 중 1장' }),
      ).toBeInTheDocument(),
    );
  });

  it('로그인이 만료된 채 왔으면 띄우지 않고, 로그인 버튼을 눌러 토큰이 지워진 뒤에도 띄우지 않는다', () => {
    setAccessToken('expired');
    const { unmount } = renderGate();
    expect(queryLogin()).toBeInTheDocument();
    unmount();

    // 카카오 · 애플 버튼은 누르면 남은 토큰을 지운다 — 로그인하지 않고 돌아온 경우
    clearAccessToken();
    renderGate();
    expect(queryLogin()).toBeInTheDocument();
  });

  it('공유 시트에서 왔으면 앱을 켜 둔 동안 건너뛰고, 다음에 켜면 보인다', () => {
    search = 'from=share';
    const first = renderGate();
    expect(queryLogin()).toBeInTheDocument();
    first.unmount();

    // 카카오 로그인에 실패해 표시 없이 돌아온 경우
    search = 'error=login';
    const second = renderGate();
    expect(queryLogin()).toBeInTheDocument();
    second.unmount();

    // 앱을 껐다 켜면 sessionStorage 가 비워진다
    window.sessionStorage.clear();
    search = '';
    renderGate();
    expect(queryLogin()).not.toBeInTheDocument();
  });
});
