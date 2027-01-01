// 잡으려는 실패: 탭에 서버가 준 개수를 붙이지 않거나 다른 칸의 개수를 붙이는 것,
// 토스트가 정한 시간(저장 실패 3초)보다 빨리 · 늦게 사라지는 것, 마우스를 올려 두거나 키보드 초점이 안에 있는데도 사라지는 것,
// 손가락으로 누른 것을 마우스처럼 붙잡아 휴대폰에서 토스트가 남는 것, [컬렉션에서 보기]가 끝난 저장물이 아니라 컬렉션 첫 화면으로 가는 것,
// 동의를 철회한 동안 정리 상태를 확인하거나 안내 줄이 없거나 [링크 담기] · [다시 정리하기]가 API 를 부르는 것, 동의 403 을 저장 실패 토스트로 보이는 것,
// 모르고 보낸 저장 · 다시 정리가 동의 403 으로 막혀도 내 정보를 다시 받지 않아 철회 화면으로 바뀌지 않는 것,
// 정리에 실패한 저장물에 정리 완료를 알리거나, 다른 탭에 갔다 돌아온 뒤 늦게 알리는 것(#489),
// 미분류를 보다가 이미 저장한 링크(컬렉션에 없는 저장물)의 [보러가기]를 눌러도 전체로 바뀌지 않는 것
import { Activity } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  AI_REAGREE_COPY,
  CONSENT_REQUIRED_COPY,
} from '@/features/consent/consent-copy';
import { saveItemSchema } from '@/features/import/api/save-item.schema';
import { ImportScreen } from '@/features/import/components/ImportScreen';
import { importQueries } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { setAccessToken } from '@/lib/api/access-token';
import { ApiError } from '@/lib/api/api-error';
import { getImportItemsSchema } from '@/lib/api/get-import-items.schema';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { getItemSchema, type ItemDetail } from '@/lib/api/get-item.schema';
import { itemQueries } from '@/lib/query/item-queries';

// 저장은 늘 실패한다 — 기본은 연결 끊김(저장 실패 토스트), 시험마다 `saveError` 를 바꾼다. 뮤테이션 훅만 흉내 낸다(C-35)
const mutations = vi.hoisted(() => ({
  saveError: new Error('끊김') as Error,
  save: { mutate: vi.fn() },
  retry: { mutate: vi.fn() },
}));

vi.mock('@/features/import/import-queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/import/import-queries')>();
  return {
    ...actual,
    useSaveItem: () => ({ isPending: false, mutate: mutations.save.mutate }),
  };
});

vi.mock('@/lib/query/item-queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/lib/query/item-queries')>();
  return {
    ...actual,
    useRetryItem: () => ({
      isPending: false,
      variables: undefined,
      mutate: mutations.retry.mutate,
    }),
  };
});

// 이미 저장한 링크 팝업(DuplicateDialog)이 [보러가기]로 옮길 라우터를 쥔다 — 가져오기 탭 안에서는 옮기지 않아야 한다
const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

const SAVE_FAILED = '링크를 저장하지 못했어요. 다시 시도해주세요.';
const COMPLETED = '정리가 완료됐어요.';
const RESET_AT = '2026-12-13T00:00:00+09:00';
// 시험 안의 지금 — 리셋 시각 전으로 고정한다. 실제 시계를 쓰면 리셋 시각이 지난 날부터 한도를 다시 받으러 가 결과가 날짜에 따라 바뀐다(#309)
const NOW = new Date('2026-12-12T12:00:00+09:00');

const failedCard = {
  originalUrl: 'https://brunch.co.kr/@example/123',
  title: '작은 습관을 만드는 방법',
  platform: 'OTHER',
  platformName: '브런치',
  chip: 'FAILED',
  memoNeeded: false,
  reclassifying: false,
  inCollection: false,
  requestedAt: '2026-12-12T03:00:00Z',
  savedAt: '2026-12-12T03:00:00Z',
};

// 정리 실패 카드만 — 더 확인할 카드가 없어 5초 확인이 돌지 않는다. 2번은 [다시 정리]가 있다
const page = getImportItemsSchema.parse({
  counts: { all: 7, unclassified: 5 },
  items: [
    { ...failedCard, itemId: 1, failReason: 'ACCESS_DENIED', retryable: false },
    { ...failedCard, itemId: 2, failReason: 'TEMPORARY', retryable: true },
  ],
  nextCursor: null,
});

const limits = getImportLimitsSchema.parse({
  save: { used: 0, limit: 20, resetAt: RESET_AT },
  retry: { used: 0, limit: 5, resetAt: RESET_AT },
  reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
});

const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '현영',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});
const WITHDRAWN = { aiTransferAgreed: false };

const CONSENT_BLOCKED = new ApiError({
  kind: 'http',
  message: '동의 필요',
  url: '/api/v1/items',
  status: 403,
  code: 'AUTH_TERMS_AGREEMENT_REQUIRED',
});

function makeSeededClient(
  me: Partial<typeof ME> = {},
  extraItems: readonly object[] = [],
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  // 미분류 탭으로 옮기는 시험이 있어 두 목록 다 심는다
  for (const filter of ['ALL', 'UNCLASSIFIED'] as const)
    queryClient.setQueryData(importQueries.items(filter).queryKey, {
      pages: [
        getImportItemsSchema.parse({
          ...page,
          items: [...extraItems, ...page.items],
        }),
      ],
      pageParams: [null],
    });
  queryClient.setQueryData(itemQueries.limits().queryKey, limits);
  queryClient.setQueryData(memberQueries.me().queryKey, { ...ME, ...me });
  return queryClient;
}

function renderScreen(
  me: Partial<typeof ME> = {},
  extraItems: readonly object[] = [],
) {
  const queryClient = makeSeededClient(me, extraItems);
  render(
    <QueryClientProvider client={queryClient}>
      <ImportScreen />
    </QueryClientProvider>,
  );
  return queryClient;
}

/** 다른 탭에 가면 Next 가 화면을 `<Activity>` 로 숨기는 것을 그대로 만든다 */
function renderHideable() {
  const queryClient = makeSeededClient();
  const ui = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={queryClient}>
      <Activity mode={mode}>
        <ImportScreen />
      </Activity>
    </QueryClientProvider>
  );
  const { rerender } = render(ui('visible'));
  return {
    queryClient,
    setMode: (mode: 'visible' | 'hidden') => rerender(ui(mode)),
  };
}

const FAILED_ETC = {
  processStatus: 'FAILED',
  failReason: 'TEMPORARY',
  category: { code: 'ETC', name: '기타' },
} as const satisfies Partial<ItemDetail>;

function detailOf(itemId: number, patch: Partial<ItemDetail> = {}) {
  return getItemSchema.parse({
    itemId,
    title: '작은 습관을 만드는 방법',
    thumbnailUrl: null,
    platform: 'OTHER',
    platformName: '브런치',
    savedAt: '2026-12-12T03:00:00Z',
    originalUrl: 'https://brunch.co.kr/@example/123',
    confirmed: false,
    bookmarked: false,
    memo: null,
    category: { code: 'LIFESTYLE', name: '라이프스타일' },
    processStatus: 'DONE',
    failReason: null,
    retry: 'HIDDEN',
    linkOnly: false,
    reclassify: 'HIDDEN',
    reclassifyResult: null,
    ...patch,
  });
}

/** 상태 확인(I-5)은 `itemIds` 가 끝났다고, 상세(S-3)는 `details` 로 답한다. `details` 에 없는 상세는 404 */
function respondCompleted(
  itemIds: readonly number[],
  details: Record<number, ItemDetail | Promise<ItemDetail>>,
) {
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
    const { pathname } = new URL(String(input), 'http://localhost');
    if (pathname.endsWith('/import/items/status'))
      return Response.json({
        data: { counts: null, items: [], completedItemIds: itemIds },
      });
    const detail = await details[Number(pathname.split('/').at(-1))];
    return detail === undefined
      ? Response.json(
          { code: 'ITEM_NOT_FOUND', message: '없는 저장물' },
          { status: 404 },
        )
      : Response.json({ data: detail });
  });
}

/** 상세 응답을 붙잡아 두었다가 돌려준 함수를 부르면 보낸다 */
function holdDetail(itemId: number) {
  let answer: (detail: ItemDetail) => void = () => undefined;
  respondCompleted([itemId], {
    [itemId]: new Promise<ItemDetail>((resolve) => {
      answer = resolve;
    }),
  });
  return () =>
    act(async () => {
      answer(detailOf(itemId));
      await vi.advanceTimersByTimeAsync(100);
    });
}

/** 상태 확인을 한 번 보내고, 뒤이은 상세 응답까지 반영되게 잠깐 흘린다 */
function checkStatus(queryClient: QueryClient, itemIds: readonly number[]) {
  return act(async () => {
    await queryClient.fetchQuery({
      ...importQueries.status(itemIds, null),
      staleTime: 0,
    });
    await vi.advanceTimersByTimeAsync(100);
  });
}

// 내 정보를 다시 받으러 간 요청은 끝나지 않게 붙잡는다 — 무효화됐는지만 본다. 되돌리기는 afterEach
function holdRefetch() {
  vi.spyOn(globalThis, 'fetch').mockReturnValue(
    new Promise<Response>(() => undefined),
  );
}

function expectMeInvalidated(queryClient: QueryClient) {
  expect(queryClient.getQueryState(memberQueries.me().queryKey)).toMatchObject({
    isInvalidated: true,
  });
}

function failSave() {
  fireEvent.change(screen.getByRole('textbox', { name: '링크' }), {
    target: { value: 'https://example.com/a' },
  });
  fireEvent.click(screen.getByRole('button', { name: '링크 담기' }));
}

const toastBox = () => {
  const box = screen.getByText(SAVE_FAILED).closest('.absolute');
  if (!(box instanceof HTMLElement)) throw new Error('토스트 자리가 없다');
  return box;
};

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  vi.setSystemTime(NOW);
  mutations.saveError = new Error('끊김');
  mutations.save.mutate.mockReset();
  mutations.save.mutate.mockImplementation(
    (_input: unknown, options: { onError: (error: Error) => void }) =>
      options.onError(mutations.saveError),
  );
  mutations.retry.mutate.mockReset();
  push.mockReset();
  // 로그인해 토큰이 있는 상태 — 토큰이 없으면 요청 전에 재발급부터 한다(client-auth.test.ts)
  setAccessToken('test-token');
  // jsdom 은 dialog 의 showModal · close 가 없다 — open 속성만 바꾸는 흉내로 채운다(공용 Dialog 테스트와 같음)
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
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('ImportScreen', () => {
  it('탭 이름 옆에 서버가 준 개수를 붙인다', () => {
    renderScreen();

    expect(screen.getByRole('tab', { name: '전체 7' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: '미분류 5' })).toBeInTheDocument();
  });

  describe('정리가 끝났다고 온 저장물', () => {
    it('정리가 완료됐으면 토스트의 [컬렉션에서 보기]가 그 상세로 간다', async () => {
      const queryClient = renderScreen();
      respondCompleted([2], { 2: detailOf(2) });

      await checkStatus(queryClient, [2]);

      expect(
        await screen.findByRole('link', { name: '컬렉션에서 보기' }),
      ).toHaveAttribute('href', '/collection/items/2?from=import');
    });

    it('정리에 실패해 기타가 됐으면 토스트를 띄우지 않는다', async () => {
      const queryClient = renderScreen();
      respondCompleted([2], { 2: detailOf(2, FAILED_ETC) });

      await checkStatus(queryClient, [2]);

      expect(screen.queryByText(COMPLETED)).not.toBeInTheDocument();
    });

    it('상세를 받지 못하면 토스트를 띄우지 않는다', async () => {
      const queryClient = renderScreen();
      respondCompleted([2], {});

      await checkStatus(queryClient, [2]);

      expect(screen.queryByText(COMPLETED)).not.toBeInTheDocument();
    });

    it('여럿이면 정리에 실패한 것을 건너뛰고 다음 저장물로 알린다', async () => {
      const queryClient = renderScreen();
      respondCompleted([1, 2], { 1: detailOf(1, FAILED_ETC), 2: detailOf(2) });

      await checkStatus(queryClient, [1, 2]);

      expect(
        await screen.findByRole('link', { name: '컬렉션에서 보기' }),
      ).toHaveAttribute('href', '/collection/items/2?from=import');
    });

    it('상세를 받는 사이 다른 탭에 갔다 돌아오면 토스트를 띄우지 않는다', async () => {
      const { queryClient, setMode } = renderHideable();
      const answerDetail = holdDetail(2);

      await checkStatus(queryClient, [2]);
      setMode('hidden');
      await answerDetail();
      setMode('visible');

      expect(screen.queryByText(COMPLETED)).not.toBeInTheDocument();
    });
  });

  it('저장 실패 토스트는 3초 뒤 사라진다', () => {
    renderScreen();
    failSave();

    act(() => vi.advanceTimersByTime(2_999));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('마우스를 올려 둔 동안은 사라지지 않고, 떠나면 다시 3초를 센다', () => {
    renderScreen();
    failSave();

    fireEvent.pointerEnter(toastBox(), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();

    fireEvent.pointerLeave(toastBox(), { pointerType: 'mouse' });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('손가락으로 누른 것은 붙잡지 않는다', () => {
    renderScreen();
    failSave();

    fireEvent.pointerEnter(toastBox(), { pointerType: 'touch' });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('키보드 초점이 안에 있는 동안은 사라지지 않는다', () => {
    renderScreen();
    failSave();

    fireEvent.focusIn(toastBox());
    act(() => vi.advanceTimersByTime(10_000));
    expect(screen.getByText(SAVE_FAILED)).toBeInTheDocument();

    fireEvent.focusOut(toastBox(), { relatedTarget: document.body });
    act(() => vi.advanceTimersByTime(3_000));
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('미분류를 보다가 컬렉션에 없는 이미 저장한 링크의 [보러가기]를 누르면 창을 닫고 전체를 보인다', async () => {
    const duplicate = saveItemSchema.parse({
      alreadySaved: true,
      item: {
        ...failedCard,
        itemId: 9,
        chip: 'PENDING',
        failReason: null,
        retryable: false,
        inCollection: false,
      },
      saveLimit: { used: 0, limit: 20, resetAt: RESET_AT },
    });
    mutations.save.mutate.mockImplementation(
      (
        _input: unknown,
        options: { onSuccess: (result: typeof duplicate) => void },
      ) => options.onSuccess(duplicate),
    );
    renderScreen();
    fireEvent.click(screen.getByRole('tab', { name: '미분류 5' }));
    // 입력하고 [링크 담기]를 누르는 것은 같다 — 응답만 이미 저장한 링크다
    failSave();

    const dialog = screen.getByRole('dialog', {
      name: '이미 담아둔 정보예요.',
    });
    fireEvent.click(within(dialog).getByRole('button', { name: '보러가기' }));

    await vi.waitFor(() =>
      expect(screen.getByRole('tab', { name: '전체 7' })).toHaveAttribute(
        'aria-selected',
        'true',
      ),
    );
    expect(
      screen.queryByRole('dialog', { name: '이미 담아둔 정보예요.' }),
    ).not.toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});

describe('ImportScreen — 동의 철회', () => {
  const notice =
    '동의를 철회해서 정리가 멈춰 있어요. 다시 동의하면 이어서 정리돼요.';

  it('동의한 회원에게는 안내 줄이 없다', () => {
    renderScreen();
    expect(screen.queryByText(notice)).not.toBeInTheDocument();
  });

  it('목록 맨 위 안내의 [다시 동의하기]는 이 화면에서 다시 동의 창을 띄운다', () => {
    renderScreen(WITHDRAWN);
    expect(screen.getByText(notice)).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: CONSENT_REQUIRED_COPY.reagree }),
    );
    expect(
      screen.getByRole('dialog', { name: AI_REAGREE_COPY.title }),
    ).toBeInTheDocument();
  });

  it('[링크 담기]는 저장하지 않고 안내 창 → [다시 동의하기]로 다시 동의 창', () => {
    renderScreen(WITHDRAWN);
    failSave();
    expect(mutations.save.mutate).not.toHaveBeenCalled();

    const dialog = screen.getByRole('dialog', {
      name: CONSENT_REQUIRED_COPY.title,
    });
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: CONSENT_REQUIRED_COPY.reagree,
      }),
    );
    expect(
      screen.getByRole('dialog', { name: AI_REAGREE_COPY.title }),
    ).toBeInTheDocument();
  });

  it('[다시 정리하기]는 다시 정리하지 않고 안내 창을 띄운다', () => {
    renderScreen(WITHDRAWN);
    fireEvent.click(screen.getByRole('button', { name: '다시 정리하기' }));

    expect(mutations.retry.mutate).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', { name: CONSENT_REQUIRED_COPY.title }),
    ).toBeInTheDocument();
  });

  it('정리가 멈춘 카드가 있어도 상태를 확인하지 않는다', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderScreen(WITHDRAWN, [
      {
        ...failedCard,
        itemId: 3,
        chip: 'PENDING',
        failReason: null,
        retryable: false,
      },
    ]);
    act(() => vi.advanceTimersByTime(6_000));

    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('모르고 보낸 저장이 동의 403 으로 막히면 저장 실패 토스트 대신 안내 창', () => {
    mutations.saveError = CONSENT_BLOCKED;
    renderScreen();
    failSave();

    expect(
      screen.getByRole('dialog', { name: CONSENT_REQUIRED_COPY.title }),
    ).toBeInTheDocument();
    expect(screen.queryByText(SAVE_FAILED)).not.toBeInTheDocument();
  });

  it('모르고 보낸 저장이 동의 403 으로 막히면 내 정보를 다시 받는다', () => {
    holdRefetch();
    mutations.saveError = CONSENT_BLOCKED;
    const queryClient = renderScreen();
    failSave();

    expectMeInvalidated(queryClient);
  });

  it('모르고 보낸 [다시 정리하기]가 동의 403 으로 막히면 안내 창을 띄우고 내 정보를 다시 받는다', () => {
    holdRefetch();
    mutations.retry.mutate.mockImplementation(
      (_itemId: number, options: { onError: (error: Error) => void }) =>
        options.onError(CONSENT_BLOCKED),
    );
    const queryClient = renderScreen();
    fireEvent.click(screen.getByRole('button', { name: '다시 정리하기' }));

    expect(
      screen.getByRole('dialog', { name: CONSENT_REQUIRED_COPY.title }),
    ).toBeInTheDocument();
    expectMeInvalidated(queryClient);
  });
});
