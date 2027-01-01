// 잡으려는 실패: 브라우저 · 공유 시트가 없는 옛 앱 · 가입 동의가 남은 사람 · 첫 화면이 아닌 곳에서 뜸, 닫았는데 또 뜸,
// 로그인한 앱에서 로그아웃하면 온보딩이 뜸
import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { SaveGuideSheet } from '@/features/onboarding/components/SaveGuideSheet';
import { shouldShowOnboarding } from '@/features/onboarding/onboarding-record';
import { makeQueryClient } from '@/lib/query/get-query-client';

let pathname = '/chat';

vi.mock('next/navigation', () => ({ usePathname: () => pathname }));

function renderSheet({
  termsAgreementRequired = false,
}: {
  termsAgreementRequired?: boolean;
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
  return render(
    <QueryClientProvider client={queryClient}>
      <SaveGuideSheet />
    </QueryClientProvider>,
  );
}

const querySheet = () =>
  screen.queryByRole('dialog', { name: '링크는 공유하기로 담아요' });

function setUserAgent(suffix: string) {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(
    `Mozilla/5.0 (Linux; Android 16)${suffix}`,
  );
}

beforeEach(() => {
  pathname = '/chat';
  setUserAgent(' CheckOutApp/1.1.0');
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
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe('SaveGuideSheet', () => {
  it('앱의 첫 화면에서 한 번 띄우고, 확인하면 다시 띄우지 않는다', async () => {
    const { unmount } = renderSheet();
    expect(querySheet()).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: '확인' }));
    expect(querySheet()).not.toBeInTheDocument();

    unmount();
    renderSheet();
    expect(querySheet()).not.toBeInTheDocument();
  });

  it.each([
    ['브라우저', ''],
    ['공유 시트가 없는 앱', ' CheckOutApp/1.0.0'],
  ])('%s에서는 띄우지 않는다', (_, suffix) => {
    setUserAgent(suffix);
    renderSheet();
    expect(querySheet()).not.toBeInTheDocument();
  });

  it('첫 화면이 아니면 띄우지 않는다', () => {
    pathname = '/collection/items/41';
    renderSheet();
    expect(querySheet()).not.toBeInTheDocument();
  });

  it('가입 동의가 남았으면 띄우지 않는다', () => {
    renderSheet({ termsAgreementRequired: true });
    expect(querySheet()).not.toBeInTheDocument();
  });

  it('로그인해야 보는 화면에 닿으면 온보딩을 본 것으로 남긴다', () => {
    renderSheet();
    expect(shouldShowOnboarding()).toBe(false);
  });
});
