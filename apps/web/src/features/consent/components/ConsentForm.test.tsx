// 잡으려는 실패: 약관 버전이 바뀐 회원에게 가입 동의를 다시 보이는 것, 처음 가입하는 사람에게 다시 동의를 보이는 것,
// 바뀌지 않은 약관까지 묻거나 보내는 것, 다 켜지 않았는데 버튼이 눌리는 것, 동의하지 않으면 탈퇴하러 갈 수 없는 것,
// 저장한 뒤 동의 상태를 다시 받으면 옮겨 가기 전에 가입 동의로 바뀌는 것,
// 버전이 오르기 전에 받아 둔 동의 상태로 양식을 골라 기존 회원에게 가입 동의를 보이는 것
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QueryBoundary } from '@/components/query-boundary/QueryBoundary';
import { ConsentForm } from '@/features/consent/components/ConsentForm';
import { termsAgreementsSchema } from '@/features/member/api/get-terms-agreements.schema';
import {
  TERMS_TYPES,
  type TermsType,
} from '@/features/member/api/terms-type.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { makeQueryClient } from '@/lib/query/get-query-client';

const replace = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams('next=/collection'),
}));

const getTermsAgreements = vi.hoisted(() => vi.fn());

vi.mock('@/features/member/member-api', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/features/member/member-api')>()),
  getTermsAgreements,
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

const AI_LABEL = '[필수] 외부 AI 전송 동의(처리위탁 · 국외 이전)';

/** 지금 버전에 동의한 약관만 받아 A-6 응답을 만든다 */
const toAgreements = (agreedTypes: readonly TermsType[]) =>
  termsAgreementsSchema.parse({
    agreements: TERMS_TYPES.map((type) => ({
      type,
      required: true,
      version: '1',
      agreed: agreedTypes.includes(type),
      agreedAt: agreedTypes.includes(type) ? '2026-12-12T03:00:00Z' : null,
    })),
  });

/** 약관 버전이 오르기 전에 받아 둔 동의 상태(모두 동의함)가 캐시에 남은 채 들어온다 */
function renderFormWithOldCache() {
  const queryClient = makeQueryClient();
  queryClient.setQueryData(
    memberQueries.termsAgreements().queryKey,
    toAgreements(TERMS_TYPES),
    { updatedAt: Date.now() - 30_000 },
  );
  render(
    <QueryClientProvider client={queryClient}>
      <QueryBoundary fallback={null}>
        <ConsentForm />
      </QueryBoundary>
    </QueryClientProvider>,
  );
}

function renderForm(agreedTypes: readonly TermsType[]) {
  const queryClient = makeQueryClient();
  const { queryKey } = memberQueries.termsAgreements();
  queryClient.setQueryData(queryKey, toAgreements(agreedTypes));
  render(
    <QueryClientProvider client={queryClient}>
      <ConsentForm />
    </QueryClientProvider>,
  );
  return {
    receive: (types: readonly TermsType[]) =>
      act(() => queryClient.setQueryData(queryKey, toAgreements(types))),
  };
}

beforeEach(() => {
  replace.mockClear();
  agree.mutate.mockReset();
  getTermsAgreements.mockReset();
  agree.error = null;
});

describe('ConsentForm', () => {
  it('처음 가입하면 가입 동의를 보인다', () => {
    renderForm([]);

    expect(
      screen.getByRole('button', { name: '동의하고 시작하기' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: '회원탈퇴' })).toBeNull();
  });

  it('버전이 바뀐 약관만 묻고, 켜면 그것만 저장한 뒤 가려던 곳으로 간다', async () => {
    const user = userEvent.setup();
    agree.mutate.mockImplementation(
      (_: unknown, options: { onSuccess: () => void }) => options.onSuccess(),
    );
    renderForm(['SERVICE', 'PRIVACY']);
    const button = screen.getByRole('button', { name: '동의하고 계속하기' });

    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(button).toBeDisabled();

    await user.click(screen.getByRole('checkbox', { name: AI_LABEL }));
    await user.click(button);

    expect(agree.mutate).toHaveBeenCalledWith(
      ['AI_TRANSFER'],
      expect.anything(),
    );
    expect(replace).toHaveBeenCalledExactlyOnceWith('/collection');
  });

  it('바뀐 약관이 둘이면 둘 다 켜야 버튼이 켜진다', async () => {
    const user = userEvent.setup();
    renderForm(['PRIVACY']);
    const button = screen.getByRole('button', { name: '동의하고 계속하기' });

    await user.click(screen.getByRole('checkbox', { name: AI_LABEL }));
    expect(button).toBeDisabled();

    await user.click(
      screen.getByRole('checkbox', { name: '[필수] 서비스 이용약관' }),
    );
    expect(button).toBeEnabled();
  });

  it('동의하지 않아도 회원탈퇴로 갈 수 있다', () => {
    renderForm(['SERVICE', 'PRIVACY']);

    expect(screen.getByRole('link', { name: '회원탈퇴' })).toHaveAttribute(
      'href',
      '/signup/withdraw',
    );
  });

  it('저장한 뒤 동의 상태를 다시 받아도 다시 동의에 머문다', () => {
    const { receive } = renderForm(['SERVICE', 'PRIVACY']);

    receive(TERMS_TYPES);

    expect(
      screen.getByRole('button', { name: '동의하고 계속하기' }),
    ).toBeInTheDocument();
  });

  it('버전이 오르기 전에 받아 둔 동의 상태가 있으면 새로 받은 뒤에 다시 동의를 보인다', async () => {
    getTermsAgreements.mockResolvedValue(toAgreements(['SERVICE', 'PRIVACY']));
    renderFormWithOldCache();

    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중');
    expect(screen.queryByRole('button')).toBeNull();
    expect(
      await screen.findByRole('button', { name: '동의하고 계속하기' }),
    ).toBeInTheDocument();
    expect(getTermsAgreements).toHaveBeenCalledOnce();
  });

  it('새로 받지 못하면 옛 동의 상태로 고르지 않고, 다시 시도하면 새로 받아 고른다', async () => {
    const user = userEvent.setup();
    // 경계가 잡은 오류를 React 가 콘솔에 남긴다
    vi.spyOn(console, 'error').mockImplementation(() => {});
    getTermsAgreements.mockRejectedValueOnce(
      new ApiError({
        kind: 'http',
        message: '요청이 올바르지 않아요.',
        url: '/members/me/terms-agreements',
        status: 400,
        code: null,
      }),
    );
    getTermsAgreements.mockResolvedValue(toAgreements(['SERVICE', 'PRIVACY']));
    renderFormWithOldCache();

    await user.click(
      await screen.findByRole('button', { name: '다시 시도하기' }),
    );

    expect(
      await screen.findByRole('button', { name: '동의하고 계속하기' }),
    ).toBeInTheDocument();
  });

  it('저장에 실패하면 문구를 보인다', () => {
    agree.error = new Error('잠시 후 다시 시도해 주세요.');
    renderForm(['SERVICE', 'PRIVACY']);

    expect(screen.getByRole('alert')).toHaveTextContent(
      '잠시 후 다시 시도해 주세요.',
    );
  });
});
