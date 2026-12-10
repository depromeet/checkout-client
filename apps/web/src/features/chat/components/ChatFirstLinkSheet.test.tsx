// 잡으려는 실패: 새로 담았는데 시트가 남거나 화면에 알리지 않는 것, 이미 담은 링크를 새로 담은 것처럼 알리는 것,
// 담기에 실패했는데 모달 시트 뒤에 가려 아무 안내가 없는 것, 시안에 없는 닫기 버튼이 붙거나 바깥을 눌러도 닫히지 않는 것,
// 동의를 철회한 동안 [링크 담기]가 저장 API 를 부르는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CHAT_COPY } from '@/features/chat/chat-copy';
import { ChatFirstLinkSheet } from '@/features/chat/components/ChatFirstLinkSheet';
import { saveItemSchema } from '@/features/import/api/save-item.schema';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { itemQueries } from '@/lib/query/item-queries';

// 이미 담은 링크 팝업(DuplicateDialog)이 [보러가기]로 옮길 라우터를 쥔다 — 이 시험은 옮기지 않는다
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const RESET_AT = '2026-12-13T00:00:00+09:00';

const limits = getImportLimitsSchema.parse({
  save: { used: 1, limit: 20, resetAt: RESET_AT },
  retry: { used: 0, limit: 5, resetAt: RESET_AT },
  reclassify: { used: 0, limit: 5, resetAt: RESET_AT },
});

const saved = (alreadySaved: boolean) =>
  saveItemSchema.parse({
    alreadySaved,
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
      requestedAt: '2026-12-12T03:00:00Z',
      savedAt: '2026-12-12T03:00:00Z',
    },
    saveLimit: { used: 2, limit: 20, resetAt: RESET_AT },
  });

// 저장 결과는 시험마다 정한다 — 뮤테이션 훅만 흉내 낸다(C-35)
type SaveOutcome =
  | { kind: 'success'; result: ReturnType<typeof saved> }
  | { kind: 'error'; error: Error };
let outcome: SaveOutcome = { kind: 'success', result: saved(false) };
const mutate = vi.fn();

const ME = myInfoSchema.parse({
  memberId: 1,
  nickname: '현영',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

vi.mock('@/features/import/import-queries', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('@/features/import/import-queries')>();
  return {
    ...actual,
    useSaveItem: () => ({
      isPending: false,
      mutate: (
        input: unknown,
        options: {
          onSuccess: (result: unknown) => void;
          onError: (error: Error) => void;
        },
      ) => {
        mutate(input);
        if (outcome.kind === 'success') options.onSuccess(outcome.result);
        else options.onError(outcome.error);
      },
    }),
  };
});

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
  outcome = { kind: 'success', result: saved(false) };
  mutate.mockClear();
});

function renderSheet(me = ME) {
  const onOpenChange = vi.fn();
  const onSaved = vi.fn();
  const onConsentRequired = vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(itemQueries.limits().queryKey, limits);
  queryClient.setQueryData(memberQueries.me().queryKey, me);
  render(
    <QueryClientProvider client={queryClient}>
      <ChatFirstLinkSheet
        open
        onOpenChange={onOpenChange}
        onSaved={onSaved}
        onConsentRequired={onConsentRequired}
      />
    </QueryClientProvider>,
  );
  return { onOpenChange, onSaved, onConsentRequired };
}

function save() {
  fireEvent.change(screen.getByRole('textbox', { name: '링크' }), {
    target: { value: 'https://example.com/a' },
  });
  fireEvent.click(screen.getByRole('button', { name: '링크 담기' }));
}

describe('ChatFirstLinkSheet', () => {
  it('제목 줄에 남은 횟수를 보인다', () => {
    renderSheet();
    expect(
      screen.getByRole('dialog', {
        name: new RegExp(CHAT_COPY.firstLinkSheetTitle),
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('남은 횟수 19/20')).toBeInTheDocument();
  });

  it('새로 담으면 시트를 닫고 화면에 알린다', () => {
    const { onOpenChange, onSaved } = renderSheet();
    save();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onSaved).toHaveBeenCalled();
  });

  it('이미 담은 링크면 시트를 닫지 않고 팝업만 띄운다', () => {
    outcome = { kind: 'success', result: saved(true) };
    const { onOpenChange, onSaved } = renderSheet();
    save();
    expect(onSaved).not.toHaveBeenCalled();
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByText('이미 담아둔 정보예요.')).toBeInTheDocument();
  });

  it('담기에 실패하면 시트 안에 실패 토스트를 보이고 시트는 그대로 둔다', () => {
    outcome = { kind: 'error', error: new Error('끊김') };
    const { onOpenChange } = renderSheet();
    save();
    expect(screen.getByText(CHAT_COPY.firstLinkSaveFailed)).toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('시안처럼 닫기 버튼이 없고, 시트 바깥(딤)을 누르면 닫는다', () => {
    const { onOpenChange } = renderSheet();
    expect(
      screen.queryByRole('button', { name: '닫기' }),
    ).not.toBeInTheDocument();

    const sheet = screen.getByRole('dialog', {
      name: CHAT_COPY.firstLinkSheetTitle,
    });
    vi.spyOn(sheet, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 500, 393, 336),
    );
    fireEvent.mouseDown(sheet, { clientX: 100, clientY: 100 });
    fireEvent.click(sheet, { clientX: 100, clientY: 100 });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('동의를 철회한 동안 [링크 담기]를 누르면 저장하지 않고 안내 창을 부른다', () => {
    const { onConsentRequired, onSaved } = renderSheet({
      ...ME,
      aiTransferAgreed: false,
    });
    save();
    expect(mutate).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalled();
    expect(onSaved).not.toHaveBeenCalled();
  });
});
