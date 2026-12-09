// 잡으려는 실패: 필수를 다 켜지 않았는데 시작 버튼이 눌리는 것, "모두 동의해요"와 각 항목이 서로 어긋나는 것,
// 서버에 보낼 약관 종류가 빠지는 것, 저장 중 · 저장 뒤 옮겨 가는 사이에 다시 눌리는 것, 저장 실패가 안 보이는 것, 저장 뒤 엉뚱한 곳으로 가는 것
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SignupConsentForm } from '@/features/consent/components/SignupConsentForm';

const REQUIRED = [
  '[필수] 만 18세 이상이에요',
  '[필수] 서비스 이용약관',
  '[필수] 개인정보 수집 · 이용',
  '[필수] 외부 AI 전송 동의 (처리위탁 · 국외 이전)',
];

const replace = vi.fn();
let searchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => searchParams,
}));

const agree = {
  mutate: vi.fn(),
  isPending: false,
  isSuccess: false,
  error: null as Error | null,
};

vi.mock('@/features/member/member-queries', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/member/member-queries')
  >()),
  useAgreeTerms: () => agree,
}));

beforeEach(() => {
  replace.mockClear();
  agree.mutate.mockReset();
  agree.isPending = false;
  agree.isSuccess = false;
  agree.error = null;
  searchParams = new URLSearchParams();
});

describe('SignupConsentForm', () => {
  it('모두 동의해요를 켜면 필수 넷이 켜지고 시작 버튼이 켜진다, 끄면 다 꺼진다', async () => {
    const user = userEvent.setup();
    render(<SignupConsentForm />);
    const start = screen.getByRole('button', { name: '동의하고 시작하기' });
    const all = screen.getByRole('checkbox', { name: '모두 동의해요' });
    expect(start).toBeDisabled();

    await user.click(all);
    for (const name of REQUIRED)
      expect(screen.getByRole('checkbox', { name })).toBeChecked();
    expect(start).toBeEnabled();

    await user.click(all);
    for (const name of REQUIRED)
      expect(screen.getByRole('checkbox', { name })).not.toBeChecked();
    expect(start).toBeDisabled();
  });

  it('필수를 하나씩 다 켜야 모두 동의해요와 시작 버튼이 켜진다', async () => {
    const user = userEvent.setup();
    render(<SignupConsentForm />);
    const start = screen.getByRole('button', { name: '동의하고 시작하기' });

    for (const name of REQUIRED.slice(0, 3))
      await user.click(screen.getByRole('checkbox', { name }));
    expect(start).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: '모두 동의해요' }),
    ).not.toBeChecked();

    await user.click(screen.getByRole('checkbox', { name: REQUIRED[3] }));
    expect(start).toBeEnabled();
    expect(
      screen.getByRole('checkbox', { name: '모두 동의해요' }),
    ).toBeChecked();
  });

  it('보기는 각 약관 화면으로 간다', () => {
    render(<SignupConsentForm />);

    expect(
      screen
        .getAllByRole('link', { name: /보기$/ })
        .map((link) => link.getAttribute('href')),
    ).toEqual(['/terms', '/privacy-policy', '/ai-consent']);
  });

  it('시작하면 서비스 · 개인정보 · 외부 AI 전송 동의를 저장한다 — 만 18세는 화면에서만 받는다', async () => {
    const user = userEvent.setup();
    render(<SignupConsentForm />);

    await user.click(screen.getByRole('checkbox', { name: '모두 동의해요' }));
    await user.click(screen.getByRole('button', { name: '동의하고 시작하기' }));

    expect(agree.mutate).toHaveBeenCalledWith(
      ['SERVICE', 'PRIVACY', 'AI_TRANSFER'],
      expect.anything(),
    );
  });

  it('저장되면 ?next 로, 이 화면이 기록에 남지 않게 옮겨 간다', async () => {
    const user = userEvent.setup();
    searchParams = new URLSearchParams({ next: '/collection' });
    agree.mutate.mockImplementation(
      (_termsTypes: unknown, options: { onSuccess: () => void }) =>
        options.onSuccess(),
    );
    render(<SignupConsentForm />);

    await user.click(screen.getByRole('checkbox', { name: '모두 동의해요' }));
    await user.click(screen.getByRole('button', { name: '동의하고 시작하기' }));

    expect(replace).toHaveBeenCalledWith('/collection');
  });

  it.each([
    ['저장하는 중', { isPending: true }],
    ['저장된 뒤 옮겨 가는 사이', { isSuccess: true }],
  ])('%s에는 다 켜도 시작 버튼이 잠긴다', async (_label, state) => {
    const user = userEvent.setup();
    Object.assign(agree, state);
    render(<SignupConsentForm />);

    await user.click(screen.getByRole('checkbox', { name: '모두 동의해요' }));

    expect(
      screen.getByRole('button', { name: '동의하고 시작하기' }),
    ).toBeDisabled();
  });

  it('저장이 실패하면 실패 문구를 띄운다', () => {
    agree.error = new Error('연결 실패');
    render(<SignupConsentForm />);

    expect(screen.getByRole('alert')).toHaveTextContent('연결 실패');
  });
});
