// 잡으려는 실패: 가입 동의가 남은 사람 · 하단 탭이 없는 화면 · 시행일 뒤에 공지가 뜸, 닫았는데 다시 들어오면 또 뜸,
// 바뀐 글을 읽으러 간 것을 닫은 것으로 쳐서 돌아오면 다른 글을 못 엶(#405)
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TermsChangeNotice } from '@/features/consent/components/TermsChangeNotice';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { makeQueryClient } from '@/lib/query/get-query-client';

let pathname = '/chat';

vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

const FUTURE = '2999-01-10T00:00:00+09:00';
const PAST = '2020-01-10T00:00:00+09:00';

function renderNotice({
  effectiveAt = FUTURE,
  termsAgreementRequired = false,
} = {}) {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    memberQueries.me().queryKey,
    // 기획 레포 be/api-auth.md A-5 응답 예시
    myInfoSchema.parse({
      memberId: 12,
      nickname: '나현',
      loginProvider: 'KAKAO',
      email: 'hy****@kakao.com',
      joinedAt: '2026-12-12T03:00:00Z',
      termsAgreementRequired,
      aiTransferAgreed: true,
    }),
  );
  const ui = () => (
    <QueryClientProvider client={queryClient}>
      <TermsChangeNotice effectiveAt={effectiveAt} />
    </QueryClientProvider>
  );
  const view = render(ui());
  return {
    ...view,
    moveTo: (path: string) => ((pathname = path), view.rerender(ui())),
  };
}

const queryNotice = () =>
  screen.queryByRole('dialog', {
    name: '이용약관과 개인정보 처리방침이 변경돼요',
  });

beforeEach(() => {
  pathname = '/chat';
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
});
afterEach(() => window.localStorage.clear());

describe('TermsChangeNotice', () => {
  it('가입 동의를 마친 회원에게 시행일과 바뀐 글 링크를 보인다', () => {
    renderNotice();

    expect(queryNotice()).toHaveTextContent('2999.01.10');
    expect(
      screen.getByRole('link', { name: '변경된 이용약관' }),
    ).toHaveAttribute('href', '/terms/upcoming');
    expect(
      screen.getByRole('link', { name: '변경된 개인정보 처리방침' }),
    ).toHaveAttribute('href', '/privacy-policy/upcoming');
  });

  it('가입 동의가 남았거나 시행일이 됐으면 띄우지 않는다', () => {
    const { unmount } = renderNotice({ termsAgreementRequired: true });
    expect(queryNotice()).not.toBeInTheDocument();
    unmount();

    renderNotice({ effectiveAt: PAST });
    expect(queryNotice()).not.toBeInTheDocument();
  });

  it('닫으면 다시 들어와도 띄우지 않는다', async () => {
    const { unmount } = renderNotice();
    await userEvent.click(screen.getByRole('button', { name: '확인했어요' }));
    expect(queryNotice()).not.toBeInTheDocument();
    unmount();

    renderNotice();
    expect(queryNotice()).not.toBeInTheDocument();
  });

  it('바뀐 글을 읽는 동안 내려가고, 돌아오면 다시 띄운다', () => {
    const { moveTo } = renderNotice();

    moveTo('/terms/upcoming');
    expect(queryNotice()).not.toBeInTheDocument();

    moveTo('/chat');
    expect(queryNotice()).toBeInTheDocument();
  });
});
