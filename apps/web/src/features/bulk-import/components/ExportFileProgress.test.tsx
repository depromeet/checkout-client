// 잡으려는 실패: 남은 개수를 넘겼는데 담기 버튼이 켜져 있는 것, 이름이 같은 사람이 없는데 보낸 사람 필터가 보이는 것,
// 찾거나 고르는 중에 묻지 않고 나가는 것, 기기 뒤로 가기에 확인 창이 안 뜨거나 취소한 뒤 다시 막지 못하는 것, 오류 화면에서까지 묻는 것, 나갔다가 앞으로 가기로 돌아오면 더는 막지 않는 것,
// 나가서 숨은 화면이 아직 지키는 것으로 남아 다른 화면의 뒤로 가기가 헛도는 것,
// [N개 담기]를 눌러도 담지 않거나 다른 링크 · 가져온 곳을 보내는 것, 담으러 갈 때 나가겠냐고 묻거나 담는 중 화면으로 바꿔 끼우지 않는 것,
// 두 번 누르면 방금 누른 담기를 다른 담기로 알리는 것, 앞서 담은 것을 정리하는 중인데 또 담는 것, 남은 개수를 받기 전에 담기 버튼이 켜져 있는 것,
// 공유받은 대화 파일을 다 쓰고도 기기에 남기거나, 고르는 중에 지워 새로고침하면 못 읽는 것
import { Activity } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, it, vi } from 'vitest';

import { checkLinksSchema } from '@/features/bulk-import/api/check-links.schema';
import { bulkImportQueries } from '@/features/bulk-import/bulk-import-queries';
import { ExportFileProgress } from '@/features/bulk-import/components/ExportFileProgress';
import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';
import type { ExportFile } from '@/features/bulk-import/export-file';
import {
  deleteSharedFile,
  openSharedFile,
} from '@/features/bulk-import/shared-file';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import * as importApi from '@/features/import/import-api';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import * as itemApi from '@/lib/api/item-api';
import { makeQueryClient } from '@/lib/query/get-query-client';
import { importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

vi.mock('@/features/bulk-import/shared-file', () => ({
  openSharedFile: vi.fn(),
  deleteSharedFile: vi.fn(),
}));

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));

const SHARED: ExportFile = { id: 0, source: 'KAKAO_TALK', file: 'shared' };
const URLS = ['https://youtu.be/a', 'https://velog.io/b', 'https://a.com/c'];
const onLeave = vi.fn();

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
  window.history.pushState(null, '', '/bulk-import');
  onLeave.mockReset();
  replace.mockReset();
  vi.restoreAllMocks();
  vi.mocked(deleteSharedFile).mockReset();
});

function kakaoTalk(sender: string, urls: readonly string[]) {
  const today = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Seoul',
  }).format(new Date());
  const [year, month, day] = today.split('-').map(Number);
  const text = urls
    .map((url) => `${year}. ${month}. ${day}. 오전 1:00, ${sender} : ${url}`)
    .join('\n');
  return new File([text], 'talk.txt');
}

function kakaoFile(sender: string, urls: readonly string[]): ExportFile {
  return { id: 1, source: 'KAKAO_TALK', file: kakaoTalk(sender, urls) };
}

/** `remaining` 이 null 이면 남은 개수를 아직 받지 못했다 */
function renderFile(
  exportFile: ExportFile,
  remaining: number | null,
  current: unknown = null,
) {
  const client = makeQueryClient();
  client.setQueryData(
    importKeys.currentBatch,
    getCurrentBatchSchema.parse({ batch: current }),
  );
  const limit = {
    used: 0,
    limit: remaining ?? 0,
    resetAt: '2027-01-04T00:00:00+09:00',
  };
  if (remaining !== null)
    client.setQueryData(
      itemQueries.limits().queryKey,
      getImportLimitsSchema.parse({
        save: limit,
        retry: limit,
        reclassify: limit,
      }),
    );
  client.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse({
      memberId: 1,
      nickname: '나',
      loginProvider: 'KAKAO',
      email: null,
      joinedAt: '2026-11-20T01:00:00Z',
      termsAgreementRequired: false,
      aiTransferAgreed: true,
    }),
  );
  const { results } = checkLinksSchema.parse({
    results: URLS.map((url, index) => ({ index, status: 'NEW', linkKey: url })),
  });
  client.setQueryData(
    bulkImportQueries.linkChecks(URLS).queryKey,
    results.map(({ index, status, linkKey }) => ({
      url: URLS[index],
      status,
      linkKey,
    })),
  );
  const view = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={client}>
      <ExportFileProvider>
        <Activity mode={mode}>
          <ExportFileProgress exportFile={exportFile} onLeave={onLeave} />
        </Activity>
      </ExportFileProvider>
    </QueryClientProvider>
  );
  const { rerender } = render(view('visible'));
  /** Next 처럼 화면을 상태째 숨기거나 다시 보인다 */
  return { setMode: (mode: 'visible' | 'hidden') => rerender(view(mode)) };
}

/** 기기 뒤로 가기 */
async function goBack() {
  await act(async () => {
    window.history.back();
    // 걷힌 칸으로 되돌아오는 것까지 기다린다
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

const openDialog = () => screen.queryByRole('dialog');

it('남은 개수를 넘으면 담기 버튼을 끄고, 사이트를 줄이면 다시 켠다', async () => {
  renderFile(kakaoFile('나', URLS), 2);
  const save = await screen.findByRole('button', { name: '3개 담기' });
  expect(save).toBeDisabled();
  expect(screen.getByText('1개 초과')).toBeInTheDocument();

  await userEvent.click(screen.getByRole('button', { name: /유튜브/ }));
  expect(screen.getByRole('button', { name: '2개 담기' })).toBeEnabled();
  expect(screen.queryByText(/초과/)).not.toBeInTheDocument();
});

it('로그인한 이름과 같은 사람이 없으면 보낸 사람 필터를 숨기고 전체를 보인다', async () => {
  renderFile(kakaoFile('다른 사람', URLS), 20);
  expect(await screen.findByRole('button', { name: '3개 담기' })).toBeEnabled();
  expect(
    screen.queryByRole('button', { name: '내가 보낸 링크만' }),
  ).not.toBeInTheDocument();
});

it('고르는 중에 뒤로 가면 묻고, [나가기]를 눌러야 나간다', async () => {
  renderFile(kakaoFile('나', URLS), 20);
  await screen.findByRole('button', { name: '3개 담기' });

  await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
  expect(openDialog()).toHaveAccessibleName('링크 고르기를 그만할까요?');
  await userEvent.click(screen.getByRole('button', { name: '취소' }));
  expect(openDialog()).not.toBeInTheDocument();
  expect(onLeave).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
  await userEvent.click(screen.getByRole('button', { name: '나가기' }));
  await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
});

it('기기 뒤로 가기에도 묻고, 한 번 더 누르면 창만 닫고 계속 막는다', async () => {
  renderFile(kakaoFile('나', URLS), 20);
  await screen.findByRole('button', { name: '3개 담기' });
  await goBack();
  expect(openDialog()).toBeInTheDocument();
  await goBack();
  expect(openDialog()).not.toBeInTheDocument();
  await goBack();
  expect(openDialog()).toBeInTheDocument();
  expect(onLeave).not.toHaveBeenCalled();
});

it('읽을 수 없는 파일이면 까닭을 알리고, 묻지 않고 나간다', async () => {
  renderFile(
    { id: 1, source: 'NOTION', file: new File(['글'], 'memo.txt') },
    20,
  );
  expect(await screen.findByText('파일을 읽지 못했어요')).toBeInTheDocument();
  expect(
    screen.getByText('노션에서 내보낸 파일이 맞는지 확인해 주세요.'),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('button', { name: '다른 파일 고르기' }),
  ).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
  expect(openDialog()).not.toBeInTheDocument();
  expect(onLeave).toHaveBeenCalledOnce();
});

it('공유받은 파일은 고르는 동안 두고, 나갈 때 지운다', async () => {
  vi.mocked(openSharedFile).mockResolvedValue(kakaoTalk('나', URLS));
  renderFile(SHARED, 20);
  await screen.findByRole('button', { name: '3개 담기' });
  expect(deleteSharedFile).not.toHaveBeenCalled();

  await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
  await userEvent.click(screen.getByRole('button', { name: '나가기' }));
  await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());
  expect(deleteSharedFile).toHaveBeenCalledOnce();
});

it('앱에 공유받은 파일이 없으면 읽지 못했다고 알리고, 남은 파일을 지운다', async () => {
  vi.mocked(openSharedFile).mockResolvedValue(null);
  renderFile(SHARED, 20);
  expect(await screen.findByText('파일을 읽지 못했어요')).toBeInTheDocument();
  expect(deleteSharedFile).toHaveBeenCalledOnce();
});

it('나간 화면으로 다시 돌아와도 기기 뒤로 가기를 막는다', async () => {
  const { setMode } = renderFile(kakaoFile('나', URLS), 20);
  await screen.findByRole('button', { name: '3개 담기' });
  await userEvent.click(screen.getByRole('button', { name: '뒤로 가기' }));
  await userEvent.click(screen.getByRole('button', { name: '나가기' }));
  await waitFor(() => expect(onLeave).toHaveBeenCalledOnce());

  setMode('hidden');
  expect(document.querySelector('[data-modal-history]')).toBeNull();
  setMode('visible');
  await screen.findByRole('button', { name: '3개 담기' });
  await goBack();
  expect(openDialog()).toBeInTheDocument();
});

const BATCH = {
  batchId: 7,
  type: 'LINK',
  status: 'PROCESSING',
  totalCount: 3,
  finishedCount: 0,
  failedCount: 0,
  attentionCount: 0,
  createdAt: '2027-01-02T03:00:00Z',
};

it('[N개 담기]를 누르면 보이는 순서대로 담고, 묻지 않고 담는 중 화면으로 바꿔 끼운다', async () => {
  const createLinkBatch = vi
    .spyOn(importApi, 'createLinkBatch')
    .mockReturnValue(new Promise(() => {}));
  vi.mocked(openSharedFile).mockResolvedValue(kakaoTalk('나', URLS));
  renderFile(SHARED, 20);
  await userEvent.click(
    await screen.findByRole('button', { name: '3개 담기' }),
  );
  await waitFor(() =>
    expect(replace).toHaveBeenCalledExactlyOnceWith('/collection/saving'),
  );
  expect(createLinkBatch).toHaveBeenCalledOnce();
  const [{ urls, source }] = createLinkBatch.mock.calls[0];
  expect(source).toBe('KAKAO_TALK');
  // 카카오톡 대화는 늦게 보낸 링크가 먼저다
  expect(urls).toEqual(URLS.toReversed());
  expect(openDialog()).not.toBeInTheDocument();
  expect(onLeave).not.toHaveBeenCalled();
  // 쥐고 있던 방문 기록 칸을 걷어, 담는 중 화면에서 뒤로 가도 헛돌지 않는다
  expect(window.history.state).toBeNull();
  expect(deleteSharedFile).toHaveBeenCalledOnce();
});

it('[N개 담기]를 빠르게 두 번 눌러도 한 번만 담고, 방금 누른 담기를 다른 담기로 알리지 않는다', async () => {
  const createLinkBatch = vi
    .spyOn(importApi, 'createLinkBatch')
    .mockReturnValue(new Promise(() => {}));
  renderFile(kakaoFile('나', URLS), 20);
  const save = await screen.findByRole('button', { name: '3개 담기' });
  await userEvent.dblClick(save);
  await waitFor(() => expect(replace).toHaveBeenCalledOnce());
  expect(createLinkBatch).toHaveBeenCalledOnce();
  expect(openDialog()).not.toBeInTheDocument();
});

it('앞서 담은 것을 정리하는 중이면 담지 않고 알리고, 창을 닫으면 그대로 고른다', async () => {
  const createLinkBatch = vi.spyOn(importApi, 'createLinkBatch');
  renderFile(kakaoFile('나', URLS), 20, BATCH);
  const save = await screen.findByRole('button', { name: '3개 담기' });
  await userEvent.click(save);
  expect(openDialog()).toHaveAccessibleName('아직 다른 링크를 담고 있어요');

  await userEvent.click(screen.getByRole('button', { name: '확인' }));
  expect(openDialog()).not.toBeInTheDocument();

  // 기기 뒤로 가기는 창만 닫는다 — 나가겠냐고 겹쳐 묻지 않는다
  await userEvent.click(save);
  await goBack();
  expect(openDialog()).not.toBeInTheDocument();
  await goBack();
  expect(openDialog()).toHaveAccessibleName('링크 고르기를 그만할까요?');
  expect(createLinkBatch).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
});

it('남은 개수를 받기 전에는 담기 버튼을 끄고, 받지 못하면 켠다', async () => {
  let fail: (error: Error) => void = () => {};
  vi.spyOn(itemApi, 'getImportLimits').mockReturnValue(
    new Promise((_resolve, reject) => (fail = reject)),
  );
  renderFile(kakaoFile('나', URLS), null);
  const save = await screen.findByRole('button', { name: '3개 담기' });
  expect(save).toBeDisabled();
  act(() => fail(ApiError.fromResponse(400, { code: 'X', message: '' }, '/')));
  await waitFor(() => expect(save).toBeEnabled());
});
