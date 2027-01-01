// 잡으려는 실패: 약관 동의 · 동의 철회 · 회원 탈퇴를 연타하면 서버로 두 번 간다.
// 동의를 철회한 뒤에도 가져오기 목록이 철회 전에 받은 '정리 중' 칩을 계속 쓴다(#348).
// 동의할 때 화면에 보여 준 글의 버전이 빠지면 서버가 버전을 올린 뒤 동의가 기록되지 않는다(#487).
// 보낸 횟수는 네트워크 층에서만 보여서 fetch 를 흉내 낸다 — 응답은 실패(409)로만 끝내 서버 응답 모양을 지어내지 않는다.
import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useAgreeTerms,
  useWithdrawAiTransfer,
  useWithdrawMember,
} from '@/features/member/member-queries';
import { setAccessToken } from '@/lib/api/access-token';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { importKeys } from '@/lib/query/item-cache-keys';

const fetchMock = vi.fn<typeof fetch>();
let answerAll: () => void = () => {};

/** 응답을 붙잡아 두었다가 `answerAll()` 로 한꺼번에 실패시킨다 — 그 사이가 "진행 중" */
function holdResponses() {
  const waiting: Array<(response: Response) => void> = [];
  fetchMock.mockImplementation(
    () => new Promise((resolve) => waiting.push(resolve)),
  );
  answerAll = () => {
    for (const resolve of waiting.splice(0))
      resolve(new Response(null, { status: 409 }));
  };
}

function renderWithClient<T>(
  useHook: () => T,
  queryClient = new QueryClient(),
) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return renderHook(useHook, { wrapper });
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  // 로그인해 토큰이 있는 상태 — 토큰이 없으면 요청 전에 재발급부터 한다(client-auth.test.ts)
  setAccessToken('test-token');
  holdResponses();
});

afterEach(() => {
  answerAll();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

/** 훅마다 변수 타입이 달라, 표에서는 "같은 값을 두 번 넘기는지"만 보게 넓힌다 (메서드 모양이라 변수 타입을 따지지 않는다) */
interface MutationProbe {
  mutate(variables: unknown): void;
  isPending: boolean;
}

interface Case {
  name: string;
  useHook: () => MutationProbe;
  variables: unknown;
}

const cases: Case[] = [
  { name: '약관 동의', useHook: useAgreeTerms, variables: ['AI_TRANSFER'] },
  {
    name: '외부 AI 전송 동의 철회',
    useHook: useWithdrawAiTransfer,
    variables: undefined,
  },
  { name: '회원 탈퇴', useHook: useWithdrawMember, variables: ['OTHER'] },
];

describe('회원 변경 요청', () => {
  it.each(cases)(
    '$name — 진행 중에 같은 요청을 연타해도 한 번만 보내고, 끝난 뒤에는 다시 보낸다',
    async ({ useHook, variables }) => {
      const { result } = renderWithClient(useHook);
      const mutate = (value: unknown) => result.current.mutate(value);

      act(() => {
        mutate(variables);
        mutate(variables);
      });
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

      act(() => answerAll());
      await waitFor(() => expect(result.current.isPending).toBe(false));

      act(() => mutate(variables));
      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    },
  );
});

describe('약관 동의 요청의 버전', () => {
  it.each([
    {
      name: '가입 동의는 약관 셋의 버전을 보낸다',
      termsTypes: ['SERVICE', 'PRIVACY', 'AI_TRANSFER'] as const,
      versions: { SERVICE: '1', PRIVACY: '1', AI_TRANSFER: '2' },
    },
    {
      name: '다시 동의는 동의한 약관의 버전만 보낸다',
      termsTypes: ['AI_TRANSFER'] as const,
      versions: { AI_TRANSFER: '2' },
    },
  ])('$name', async ({ termsTypes, versions }) => {
    const { result } = renderWithClient(useAgreeTerms);

    act(() => result.current.mutate(termsTypes));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const [, init] = fetchMock.mock.calls[0] ?? [];
    expect(JSON.parse(String(init === undefined ? '' : init.body))).toEqual({
      termsTypes,
      versions,
    });
  });
});

describe('외부 AI 전송 동의 철회를 다른 탭에 반영', () => {
  it('철회하면 가져오기 전체 · 미분류 목록을 무효화한다', async () => {
    const client = makeQueryClient();
    const listKeys = [
      importKeys.items('ALL'),
      importKeys.items('UNCLASSIFIED'),
    ];
    const emptyPage = getImportItemsSchema.parse({
      counts: { all: 0, unclassified: 0 },
      items: [],
      nextCursor: null,
    });
    for (const key of listKeys)
      client.setQueryData(key, { pages: [emptyPage], pageParams: [null] });
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    const { result } = renderWithClient(useWithdrawAiTransfer, client);

    await act(() => result.current.mutateAsync());

    for (const key of listKeys)
      expect(client.getQueryState(key)).toMatchObject({ isInvalidated: true });
  });
});
