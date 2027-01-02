// 잡으려는 실패: 메뉴가 열리거나 닫히지 않는 것, 메뉴에서 다른 시트가 열리거나 둘이 함께 열리는 것,
// 휴대폰에서 브라우저 북마크를 누를 수 있거나 PC 에서 막히는 것, 링크로 담기 시트의 문구가 시안과 다른 것,
// 담았는데 시트가 남거나 알림이 없는 것, 담는 중에 시트가 닫혀 결과 안내를 볼 수 없는 것, 취소했는데 쓰던 글이 남는 것,
// 컬렉션에 들어오기만 해도 저장 한도를 묻는 것, [이미지로 담기]가 사진첩을 열지 않거나 담을 수 없는 이미지를 골라도 알림이 없는 것,
// 여러 장을 골랐는데 담지 않거나 담는 중 화면으로 가지 않는 것, 한도를 다 썼거나 동의를 철회했는데 시트가 열리는 것,
// 다시 동의했는데 가져오기가 이어지지 않는 것, 고른 곳과 다른 가이드로 가는 것,
// 한 번에 담는 중인데 [앱에서 가져오기]가 열리거나 [링크로 담기]까지 막히는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CollectionAddFab } from '@/features/collection/components/CollectionAddFab';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { saveItemSchema } from '@/features/import/api/save-item.schema';
import { importMutationKeys } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

const { push, agree, saveImages } = vi.hoisted(() => ({
  push: vi.fn(),
  agree: vi.fn(),
  saveImages: vi.fn<(input: unknown) => void>(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const RESET_AT = '2026-12-25T00:00:00+09:00';
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)';
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0';

const limits = getImportLimitsSchema.parse({
  save: { used: 0, limit: 20, resetAt: RESET_AT },
  retry: { used: 0, limit: 5, resetAt: RESET_AT },
  reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
});

const me = myInfoSchema.parse({
  memberId: 1,
  nickname: '현영',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

const saved = saveItemSchema.parse({
  alreadySaved: false,
  item: {
    itemId: 1,
    originalUrl: 'https://example.com/a',
    title: null,
    platform: 'OTHER',
    platformName: 'example',
    chip: 'PENDING',
    failReason: null,
    retryable: false,
    memoNeeded: false,
    reclassifying: false,
    inCollection: false,
    requestedAt: '2026-12-24T03:00:00Z',
    savedAt: '2026-12-24T03:00:00Z',
  },
  saveLimit: { used: 1, limit: 20, resetAt: RESET_AT },
});

// 뮤테이션 훅만 흉내 낸다(C-35)
vi.mock('@/features/import/import-queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/import/import-queries')>();
  return {
    ...actual,
    useSaveImages: () => ({ mutate: saveImages }),
    useSaveItem: () => ({
      isPending: false,
      mutate: (
        _input: unknown,
        options: { onSuccess: (result: unknown) => void },
      ) => options.onSuccess(saved),
    }),
  };
});

vi.mock('@/features/member/member-queries', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/member/member-queries')
  >()),
  useAgreeTerms: () => ({
    isPending: false,
    error: null,
    reset: vi.fn(),
    mutate: agree,
  }),
}));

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
});

afterEach(async () => {
  // 창을 닫으며 부른 뒤로 가기는 늦게 끝난다 — 남겨 두면 다음 시험에서 연 시트를 닫는다(#412)
  await act(() => new Promise((resolve) => setTimeout(resolve, 20)));
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function renderMenu(userAgent = IPHONE) {
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(itemQueries.limits().queryKey, limits);
  queryClient.setQueryData(memberQueries.me().queryKey, me);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionAddMenuRequest>
        <CollectionAddMenu hideApp={false} hideImage={false}>
          <CollectionAddFab />
        </CollectionAddMenu>
      </CollectionAddMenuRequest>
    </QueryClientProvider>,
  );
  return queryClient;
}

const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));

function openFromMenu(name: string) {
  press('담기 메뉴 열기');
  press(name);
}

/** 열려 있는 창 이름 — 닫힌 창은 역할로 잡히지 않는다 */
const openDialogs = () =>
  screen
    .queryAllByRole('dialog')
    .map((dialog) => dialog.getAttribute('aria-label'));

describe('CollectionAddMenu', () => {
  it('+ 버튼으로 메뉴를 열고 X 버튼 · 빈 곳 · Esc 로 닫는다', () => {
    renderMenu();
    expect(openDialogs()).toEqual([]);

    press('담기 메뉴 열기');
    expect(openDialogs()).toEqual(['담기 메뉴']);
    press('담기 메뉴 닫기');
    expect(openDialogs()).toEqual([]);

    press('담기 메뉴 열기');
    fireEvent.click(screen.getByRole('dialog', { name: '담기 메뉴' }));
    expect(openDialogs()).toEqual([]);

    press('담기 메뉴 열기');
    fireEvent(
      screen.getByRole('dialog', { name: '담기 메뉴' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(openDialogs()).toEqual([]);
  });

  it.each([
    ['링크로 담기', '링크로 담기'],
    ['앱에서 가져오기', '어디서 가져올까요?'],
  ])('[%s]를 누르면 메뉴를 닫고 그 시트만 연다', (action, sheet) => {
    renderMenu();
    openFromMenu(action);
    expect(openDialogs()).toEqual([sheet]);
  });

  it('휴대폰에서는 브라우저 북마크를 끄고 까닭을 알린다', () => {
    renderMenu(IPHONE);
    openFromMenu('앱에서 가져오기');
    const bookmark = screen.getByRole('button', {
      name: '브라우저 북마크에서 가져오기',
    });
    expect(bookmark).toBeDisabled();
    expect(bookmark).toHaveAccessibleDescription(
      '브라우저 북마크에서 가져오기는 PC만 지원해요.',
    );
    expect(
      screen.getByRole('button', { name: '카카오톡에서 가져오기' }),
    ).toBeEnabled();
  });

  it('PC 에서는 브라우저 북마크를 누를 수 있고 안내가 없다', () => {
    renderMenu(WINDOWS);
    openFromMenu('앱에서 가져오기');
    expect(
      screen.getByRole('button', { name: '브라우저 북마크에서 가져오기' }),
    ).toBeEnabled();
    expect(screen.queryByText(/PC만 지원해요/)).not.toBeInTheDocument();
  });

  it('링크로 담기 시트는 시안 문구를 쓴다', () => {
    renderMenu();
    openFromMenu('링크로 담기');
    expect(screen.getByText('남은 개수 20')).toBeInTheDocument();
    expect(
      screen.getByPlaceholderText('메모를 쓰면 분류가 더 정확해져요.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '담기' })).toBeInTheDocument();
  });

  it('새로 담으면 시트를 닫고 담았다고 알린다', () => {
    renderMenu();
    openFromMenu('링크로 담기');
    fireEvent.change(screen.getByRole('textbox', { name: '링크' }), {
      target: { value: 'https://example.com/a' },
    });
    press('담기');
    expect(openDialogs()).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent(/^링크를 담았어요\.$/);
  });

  it('취소하면 시트를 닫고 쓰던 글을 비운다', () => {
    renderMenu();
    openFromMenu('링크로 담기');
    fireEvent.change(screen.getByRole('textbox', { name: '링크' }), {
      target: { value: 'https://example.com/a' },
    });
    press('취소');
    expect(openDialogs()).toEqual([]);
    openFromMenu('링크로 담기');
    expect(screen.getByRole('textbox', { name: '링크' })).toHaveValue('');
  });

  it('담는 중에는 시트가 닫히지 않는다', async () => {
    const queryClient = renderMenu();
    openFromMenu('링크로 담기');
    // 끝나지 않는 저장을 걸어 둔다
    await act(async () => {
      void queryClient
        .getMutationCache()
        .build(queryClient, {
          mutationKey: importMutationKeys.save,
          mutationFn: () => new Promise<never>(() => {}),
        })
        .execute(undefined);
      // React Query 는 진행 상태를 다음 타이머에 알린다
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent(
      screen.getByRole('dialog', { name: '링크로 담기' }),
      new Event('cancel', { cancelable: true }),
    );
    expect(openDialogs()).toEqual(['링크로 담기']);
  });

  it('[이미지로 담기]를 누르면 메뉴를 닫고 사진첩을 열며, 담을 수 없는 이미지면 시트에서 까닭을 알린다', async () => {
    const openPicker = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => {});
    // jsdom 에는 ResizeObserver 가 없다 — 시트의 토스트가 자리를 잡을 때 쓴다
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    );
    renderMenu();
    openFromMenu('이미지로 담기');
    expect(openDialogs()).toEqual([]);
    expect(openPicker).toHaveBeenCalledOnce();

    const gif = new File(['GIF89a'], 'a.gif');
    fireEvent.change(screen.getByLabelText('담을 이미지'), {
      target: { files: [gif] },
    });
    expect(
      await screen.findByText('GIF는 담을 수 없어요.'),
    ).toBeInTheDocument();
    expect(openDialogs()).toEqual(['이미지로 담기']);
  });

  it('여러 장을 고르면 담기 시작하고 담는 중 화면으로 간다', () => {
    vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    renderMenu();
    openFromMenu('이미지로 담기');
    const png = new File([new Uint8Array(PNG_SIGNATURE)], 'a.png');
    const gif = new File(['GIF89a'], 'a.gif');
    fireEvent.change(screen.getByLabelText('담을 이미지'), {
      target: { files: [png, gif, png] },
    });
    // 준비를 기다리지 않고 바로 옮긴다 — 준비는 담는 중 화면이 보인다
    expect(push).toHaveBeenCalledExactlyOnceWith('/collection/saving');
    expect(saveImages).toHaveBeenCalledExactlyOnceWith({
      kind: 'files',
      files: [png, gif, png],
    });
  });

  it.each(['링크로 담기', '앱에서 가져오기'])(
    '이번 주 링크 한도를 다 쓰면 [%s] 대신 안내 창을 연다',
    (action) => {
      const queryClient = renderMenu();
      const usedUp = { used: 500, limit: 500, resetAt: RESET_AT };
      queryClient.setQueryData(itemQueries.limits().queryKey, {
        ...limits,
        save: usedUp,
        saveByType: { link: usedUp, image: limits.save },
      });
      openFromMenu(action);
      expect(
        screen.getByRole('dialog', {
          name: '이번 주에 담을 수 있는 링크를 모두 썼어요.',
        }),
      ).toBeInTheDocument();
      expect(openDialogs()).toHaveLength(1);
    },
  );

  it('동의를 철회했으면 [앱에서 가져오기]에서 먼저 묻고, 동의하면 가져올 곳을 고른다', () => {
    agree.mockImplementation(
      (_types: unknown, options: { onSuccess: () => void }) =>
        options.onSuccess(),
    );
    const queryClient = renderMenu();
    queryClient.setQueryData(memberQueries.me().queryKey, {
      ...me,
      aiTransferAgreed: false,
    });
    openFromMenu('앱에서 가져오기');
    expect(openDialogs()).toHaveLength(1);
    expect(openDialogs()).not.toContain('어디서 가져올까요?');

    press('동의하기');
    expect(openDialogs()).toEqual(['어디서 가져올까요?']);
  });

  it.each([
    ['카카오톡에서 가져오기', '/bulk-import/kakaotalk/guide'],
    ['노션에서 가져오기', '/bulk-import/notion/guide'],
    ['브라우저 북마크에서 가져오기', '/bulk-import/browser/guide'],
  ])('[%s]를 누르면 그 가이드로 간다', async (source, href) => {
    renderMenu(WINDOWS);
    openFromMenu('앱에서 가져오기');
    press(source);
    await waitFor(() => expect(push).toHaveBeenLastCalledWith(href));
  });

  it.each([
    ['LINK', '아직 다른 링크를 담고 있어요'],
    ['IMAGE', '아직 다른 이미지를 담고 있어요'],
  ])(
    '%s 를 한 번에 담는 중이면 [앱에서 가져오기] 대신 안내 창을 열고, [링크로 담기]는 그대로 연다',
    (type, title) => {
      const queryClient = renderMenu();
      queryClient.setQueryData(
        importKeys.currentBatch,
        getCurrentBatchSchema.parse({
          batch: {
            batchId: 7,
            type,
            status: 'PROCESSING',
            totalCount: 3,
            finishedCount: 1,
            failedCount: 0,
            attentionCount: 0,
            createdAt: '2027-01-02T03:00:00Z',
          },
        }),
      );
      openFromMenu('앱에서 가져오기');
      expect(screen.getByRole('dialog')).toHaveAccessibleName(title);
      press('확인');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      openFromMenu('링크로 담기');
      expect(openDialogs()).toEqual(['링크로 담기']);
    },
  );

  it('링크로 담기를 열기 전에는 저장 한도를 보지 않는다', () => {
    const queryClient = renderMenu();
    const limitsQuery = queryClient
      .getQueryCache()
      .find({ queryKey: itemQueries.limits().queryKey });
    const isWatching = () =>
      limitsQuery !== undefined && limitsQuery.isActive();
    expect(isWatching()).toBe(false);
    openFromMenu('링크로 담기');
    expect(isWatching()).toBe(true);
  });
});
