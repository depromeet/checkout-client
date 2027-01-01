// 잡으려는 실패: 사유 → 확인 → 완료 · 실패 단계가 엉뚱하게 넘어가는 것, [다시 시도하기]가 같은 사유로 다시 보내지 않는 것,
// 다시 보내는 동안 실패 화면이 사라지는 것, 실패 [취소] · 왼쪽 위 뒤로 가기가 마이페이지로 가지 않는 것,
// 마이페이지를 새로 열어 거기서 뒤로 가면 탈퇴 화면으로 다시 들어가는 것,
// 다시 동의에서 들어온 회원을 마이페이지로 보내는 것,
// 실패한 뒤 확인 창이 쌓은 기록 칸이 남아 [취소] · 기기 뒤로 가기를 두 번 눌러야 하는 것(#387)
import { useState } from 'react';

import type { MutationStatus } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WithdrawForm } from '@/features/mypage/components/WithdrawForm';

const replace = vi.fn();
const back = vi.fn();

/** 이 앱의 방문 기록을 심는다 — 맨 끝이 지금 화면 */
function stubHistory(paths: readonly string[]) {
  Object.defineProperty(window, 'navigation', {
    value: {
      canGoBack: paths.length > 1,
      entries: () =>
        paths.map((path) => ({ url: `${window.location.origin}${path}` })),
      currentEntry: { index: paths.length - 1 },
    },
    configurable: true,
  });
}

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace, back }),
  usePathname: () => '/mypage/withdraw',
}));

// 탈퇴 폼은 늘 두 콜백을 넘긴다
interface MutateOptions {
  onSuccess: () => void;
  onError: () => void;
}

// 탈퇴 뮤테이션 흉내 — 보낸 요청을 붙잡아 두고 시험이 성공 · 실패로 끝낸다(C-35)
const mutate = vi.fn();
let finish: (result: 'success' | 'error') => void = () => {};

function useFakeWithdrawMember() {
  const [status, setStatus] = useState<MutationStatus>('idle');
  const [variables, setVariables] = useState<readonly string[]>();
  return {
    status,
    variables,
    isPending: status === 'pending',
    isSuccess: status === 'success',
    isError: status === 'error',
    mutate: (reasons: readonly string[], options: MutateOptions) => {
      mutate(reasons);
      setVariables(reasons);
      setStatus('pending');
      finish = (result) => {
        setStatus(result);
        if (result === 'success') options.onSuccess();
        else options.onError();
      };
    },
  };
}

vi.mock('@/features/member/member-queries', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/member/member-queries')
  >()),
  useWithdrawMember: () => useFakeWithdrawMember(),
}));

async function submitWithOther() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('checkbox', { name: '기타' }));
  await user.click(screen.getByRole('button', { name: '탈퇴하기' }));
  const sheet = screen.getByRole('dialog', { name: '탈퇴할까요?' });
  await user.click(within(sheet).getByRole('button', { name: '탈퇴하기' }));
  return user;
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
  mutate.mockClear();
  replace.mockClear();
  stubHistory(['/chat', '/mypage', '/mypage/withdraw']);
  back.mockClear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('WithdrawForm', () => {
  it('사유 → 확인 시트 [탈퇴하기]가 고른 사유로 보내고, 성공하면 완료 화면', async () => {
    render(<WithdrawForm from="mypage" />);
    await submitWithOther();

    expect(mutate).toHaveBeenCalledWith(['OTHER']);
    act(() => finish('success'));

    expect(screen.getByText('회원 탈퇴가 완료됐어요!')).toBeInTheDocument();
  });

  it('실패하면 실패 화면 — [다시 시도하기]는 같은 사유로 다시 보내고, 보내는 동안에도 실패 화면에 머문다', async () => {
    render(<WithdrawForm from="mypage" />);
    const user = await submitWithOther();
    act(() => finish('error'));

    expect(screen.getByText('탈퇴하지 못했어요')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '다시 시도하기' }));
    expect(mutate).toHaveBeenLastCalledWith(['OTHER']);
    expect(screen.getByText('탈퇴하지 못했어요')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '다시 시도하기' }),
    ).toBeDisabled();

    act(() => finish('success'));
    expect(screen.getByText('회원 탈퇴가 완료됐어요!')).toBeInTheDocument();
  });

  it.each(['취소', '뒤로 가기'])(
    '실패 화면 [%s]는 들어온 마이페이지로 돌아간다 — 마이페이지를 기록에 또 쌓지 않는다',
    async (name) => {
      render(<WithdrawForm from="mypage" />);
      const user = await submitWithOther();
      act(() => finish('error'));
      const go = vi.spyOn(window.history, 'go').mockReturnValue();

      await user.click(screen.getByRole('button', { name }));

      expect(go).toHaveBeenCalledExactlyOnceWith(-1);
      expect(replace).not.toHaveBeenCalled();
    },
  );

  it('바로 앞이 마이페이지가 아니어도 실패 화면 [취소]는 마이페이지로 간다', async () => {
    stubHistory(['/mypage', '/chat', '/mypage/withdraw']);
    render(<WithdrawForm from="mypage" />);
    const user = await submitWithOther();
    act(() => finish('error'));
    const go = vi.spyOn(window.history, 'go').mockReturnValue();

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(go).toHaveBeenCalledExactlyOnceWith(-2);
  });

  it('실패하면 확인 창이 쌓은 기록 칸을 걷는다', async () => {
    render(<WithdrawForm from="mypage" />);
    await submitWithOther();
    const isDialogEntry = expect.objectContaining({ modalDialog: true });
    expect(window.history.state).toEqual(isDialogEntry);

    act(() => finish('error'));

    await vi.waitFor(() =>
      expect(window.history.state).not.toEqual(isDialogEntry),
    );
    expect(screen.getByText('탈퇴하지 못했어요')).toBeInTheDocument();
  });

  it('주소로 바로 들어왔으면 실패 화면 [취소]가 마이페이지로 바꿔 끼운다', async () => {
    stubHistory(['/mypage/withdraw']);
    render(<WithdrawForm from="mypage" />);
    const user = await submitWithOther();
    act(() => finish('error'));

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(replace).toHaveBeenCalledWith('/mypage');
    expect(back).not.toHaveBeenCalled();
  });

  it('사유 화면 왼쪽 위 뒤로 가기는 브라우저 뒤로 가기 그대로다', async () => {
    const user = userEvent.setup();
    render(<WithdrawForm from="mypage" />);

    await user.click(screen.getByRole('button', { name: '뒤로 가기' }));

    expect(back).toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('다시 동의에서 들어왔으면 실패 화면 [취소]가 마이페이지 대신 다시 동의로 돌아간다', async () => {
    stubHistory(['/signup/consent', '/signup/withdraw']);
    render(<WithdrawForm from="reagree" />);
    const user = await submitWithOther();
    act(() => finish('error'));

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(back).toHaveBeenCalledOnce();
    expect(replace).not.toHaveBeenCalled();
  });

  it('다시 동의의 탈퇴 화면을 주소로 바로 열었으면 뒤로 가기가 다시 동의로 바꿔 끼운다', async () => {
    stubHistory(['/signup/withdraw']);
    const user = userEvent.setup();
    render(<WithdrawForm from="reagree" />);

    await user.click(screen.getByRole('button', { name: '뒤로 가기' }));

    expect(replace).toHaveBeenCalledWith('/signup/consent');
  });
});
