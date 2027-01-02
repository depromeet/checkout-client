// 잡으려는 실패: 올리는 중 · 담지 못함 · 모두 중복 · 정리 중을 서로 바꿔 그리는 것, 뺀 중복을 개수에 넣거나 알리지 않는 것,
// 다른 담기의 중복 수를 붙이는 것, 하나라도 남았는데 100% 로 보이는 것, 새로고침한 뒤 진행이 사라지는 것,
// 보여 줄 담기가 없는데 빈 화면에 남는 것, 담을 수 없어 뺀 수를 알리지 않는 것,
// 다 끝났는데 결과를 보이지 않거나 확인을 알리지 않는 것, 확인한 순간 보던 결과가 사라지고 컬렉션으로 튕기는 것,
// 정리 중인데 확인을 보내는 것, 담지 못한 개수 · 남은 개수를 틀리게 보이는 것, [다른 이미지 고르기]가 사진첩을 열지 않는 것,
// [담은 이미지 보기]가 전체 목록의 이미지 탭을 열지 않는 것, 확인이 필요한 개수를 알리지 않는 것,
// 준비하는 동안 아무 표시가 없는 것, 다시 골랐는데 앞에서 준비한 것까지 세는 것, 읽지 못한 한 장 때문에 나머지까지 못 담는 것, 한도를 넘었는데 그대로 담는 것,
// 뺄 이미지까지 준비하는 것, 미리보기와 준비가 파일을 두 번 읽는 것(Android 크롬은 실패한다), 브라우저가 그리지 못하는 이미지(HEIC)가 깨진 그림으로 남거나 두 번 변환하는 것, 제외 화면을 나갈 때 보던 화면까지 나가거나 방문 기록이 남는 것,
// 링크를 담는데 이미지라고 쓰는 것, [다른 파일 고르기]가 가져올 곳을 열지 않는 것, 목록에서 모두 해결하고 돌아와도 옛 개수가 남는 것
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as collectionApi from '@/features/collection/collection-api';
import { CollectionAddMenu } from '@/features/collection/components/CollectionAddMenu';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import { ImportBatchScreen } from '@/features/import/components/ImportBatchScreen';
import * as importApi from '@/features/import/import-api';
import {
  importMutationKeys,
  type SaveLinksInput,
} from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { collectionKeys, importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

const { push, replace, back } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
}));
const router = { push, replace, back };
vi.mock('next/navigation', () => ({
  useRouter: () => router,
}));

beforeEach(() => {
  replace.mockReset();
  back.mockReset();
  vi.spyOn(importApi, 'confirmBatch').mockResolvedValue(null);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const count = (used: number, limit: number) => ({
  used,
  limit,
  resetAt: '2027-01-04T00:00:00+09:00',
});
const limits = getImportLimitsSchema.parse({
  save: count(0, 20),
  retry: count(0, 20),
  reclassify: count(0, 20),
  saveByType: { link: count(1, 500), image: count(194, 500) },
});
const me = myInfoSchema.parse({
  memberId: 1,
  nickname: '나현',
  loginProvider: 'KAKAO',
  email: null,
  joinedAt: '2026-11-20T01:00:00Z',
  termsAgreementRequired: false,
  aiTransferAgreed: true,
});

const batch = {
  batchId: 7,
  type: 'IMAGE',
  status: 'PROCESSING',
  totalCount: 214,
  finishedCount: 213,
  failedCount: 0,
  attentionCount: 0,
  createdAt: '2026-12-28T03:00:00Z',
};
/** 세 장을 골랐고 두 장은 같은 이미지다 */
const PICKED = ['a', 'b', 'a'];

interface RenderOptions {
  current: unknown;
  /** 이 기기에서 한 담기 — 없으면 새로고침했거나 다른 기기에서 담은 것이다 */
  save?: () => Promise<unknown>;
  /** 담기로 보낸 것 — 없으면 이미지 세 장(두 장은 같은 이미지) */
  links?: SaveLinksInput;
}

/**
 * React Query 는 바뀐 상태를 다음 타이머에 알리고, React 는 `act` 가 끝나야 그린다.
 * 확인(I-9)이 끝나 진행 상황을 비운 것까지 그리게 `act` 를 나눠 몇 번 돌린다
 */
async function flush() {
  for (let turn = 0; turn < 5; turn += 1)
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
}

async function renderScreen({ current, save, links }: RenderOptions) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  queryClient.setQueryData(
    importKeys.currentBatch,
    getCurrentBatchSchema.parse({ batch: current }),
  );
  queryClient.setQueryData(itemQueries.limits().queryKey, limits);
  queryClient.setQueryData(memberQueries.me().queryKey, me);
  // 이미지는 준비를 모두 마친 뒤부터 본다
  if (save !== undefined && links === undefined)
    for (const name of PICKED)
      await queryClient
        .getMutationCache()
        .build(queryClient, {
          mutationKey: importMutationKeys.prepareImage,
          mutationFn: () =>
            Promise.resolve({
              kind: 'ready',
              image: new Blob([name]),
              originalHash: name.repeat(64),
            }),
        })
        .execute(undefined);
  if (save !== undefined)
    void queryClient
      .getMutationCache()
      .build(queryClient, {
        mutationKey:
          links === undefined
            ? importMutationKeys.saveImages
            : importMutationKeys.saveLinks,
        mutationFn: save,
      })
      .execute(links ?? { files: PICKED.map((name) => new Blob([name])) })
      .catch(() => undefined);
  render(
    <QueryClientProvider client={queryClient}>
      <CollectionAddMenuRequest>
        <CollectionAddMenu hideApp={false} hideImage={false}>
          <ImportBatchScreen />
        </CollectionAddMenu>
      </CollectionAddMenuRequest>
    </QueryClientProvider>,
  );
  await flush();
  return queryClient;
}

const heading = () => screen.getByRole('heading', { level: 2 });
const progress = () => screen.getByRole('progressbar', { name: '진행 상황' });

describe('ImportBatchScreen', () => {
  it('올리는 동안에는 겹친 이미지를 뺀 수로 0% 를 보인다', async () => {
    await renderScreen({ current: null, save: () => new Promise(() => {}) });
    expect(heading()).toHaveTextContent(
      '중복 1개를 제외한 이미지 2개를 담고 있어요',
    );
    expect(progress()).toHaveTextContent('0% 완료');
    expect(replace).not.toHaveBeenCalled();
  });

  it('담은 뒤에는 서버의 개수와 비율, 이번에 뺀 중복 수를 보인다', async () => {
    await renderScreen({
      current: batch,
      save: () =>
        Promise.resolve({ kind: 'started', batch, duplicateCount: 2 }),
    });
    expect(heading()).toHaveTextContent(
      '중복 2개를 제외한 이미지 214개를 담고 있어요',
    );
    // 213/214 = 99.5%
    expect(progress()).toHaveTextContent('99% 완료');
    expect(importApi.confirmBatch).not.toHaveBeenCalled();
  });

  it('다른 담기로 바뀌었으면 앞서 뺀 중복 수를 붙이지 않는다', async () => {
    await renderScreen({
      current: { ...batch, batchId: 8 },
      save: () =>
        Promise.resolve({ kind: 'started', batch, duplicateCount: 2 }),
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담고 있어요$/);
  });

  it('이 기기에서 담지 않았어도 진행을 보인다', async () => {
    await renderScreen({ current: { ...batch, type: 'LINK' } });
    expect(heading()).toHaveTextContent(/^링크 214개를 담고 있어요$/);
  });

  it('올리다 실패하면 담지 못했다고 알린다', async () => {
    await renderScreen({
      current: null,
      save: () => Promise.reject(new Error('실패')),
    });
    expect(heading()).toHaveTextContent('이미지를 담지 못했어요');
    expect(screen.getByText('잠시 후 다시 시도해 주세요.')).toBeInTheDocument();
    // 세 장 중 두 장은 같은 이미지라 두 장으로 센다
    expect(screen.getByText('담지 못한 이미지')).toBeInTheDocument();
    expect(screen.getByText('2개')).toBeInTheDocument();
  });

  it('모두 이미 담은 이미지면 새로 담을 것이 없다고 알린다', async () => {
    await renderScreen({
      current: null,
      save: () => Promise.resolve({ kind: 'allDuplicate' }),
    });
    expect(heading()).toHaveTextContent('새로 담을 이미지가 없어요');

    const openPicker = vi
      .spyOn(HTMLInputElement.prototype, 'click')
      .mockImplementation(() => undefined);
    fireEvent.click(screen.getByRole('button', { name: '다른 이미지 고르기' }));
    expect(openPicker).toHaveBeenCalledTimes(1);
  });

  it('다 끝나면 결과를 보이고 확인을 알린다 — 확인한 뒤에도 결과가 남는다', async () => {
    const queryClient = await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(importApi.confirmBatch).toHaveBeenCalledExactlyOnceWith(7);
    // 확인하면 배너가 볼 진행 상황은 비워진다
    expect(queryClient.getQueryData(importKeys.currentBatch)).toEqual({
      batch: null,
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(screen.getByRole('definition')).toHaveTextContent('306 / 500');
    expect(screen.queryByText(/담지 못한/)).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('[담은 이미지 보기]는 전체 목록의 이미지 탭을 연다', async () => {
    await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(
      screen.getByRole('link', { name: '담은 이미지 보기' }),
    ).toHaveAttribute('href', '/collection/all?type=IMAGE');
  });

  it('보고 있는 동안 끝나면 결과로 바뀐다', async () => {
    const queryClient = await renderScreen({ current: batch });
    expect(progress()).toBeInTheDocument();
    act(() => {
      queryClient.setQueryData(
        importKeys.currentBatch,
        getCurrentBatchSchema.parse({
          batch: { ...batch, status: 'DONE', finishedCount: 214 },
        }),
      );
    });
    await flush();
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(importApi.confirmBatch).toHaveBeenCalledExactlyOnceWith(7);
  });

  it('확인을 알리지 못해도 결과를 보인다', async () => {
    vi.spyOn(importApi, 'confirmBatch').mockRejectedValue(new Error('실패'));
    await renderScreen({
      current: { ...batch, status: 'DONE', finishedCount: 214 },
    });
    expect(heading()).toHaveTextContent(/^이미지 214개를 담았어요$/);
    expect(replace).not.toHaveBeenCalled();
  });

  it('보여 줄 담기가 없으면 컬렉션으로 보낸다', async () => {
    await renderScreen({ current: null });
    expect(replace).toHaveBeenCalledExactlyOnceWith('/collection');
  });

  it('확인이 필요한 것이 있으면 담은 개수와 함께 보이고 이번에 담은 것만 모은 목록으로 잇는다', async () => {
    vi.spyOn(collectionApi, 'getAttentionItems').mockRejectedValue(
      new Error('실패'),
    );
    await renderScreen({
      current: {
        ...batch,
        status: 'DONE',
        finishedCount: 214,
        attentionCount: 2,
      },
    });
    expect(
      screen.getAllByRole('definition').map(({ textContent }) => textContent),
    ).toEqual(['214개', '306 / 500']);
    expect(
      screen.getByRole('link', { name: '확인이 필요한 이미지 2개' }),
    ).toHaveAttribute('href', '/collection/attention?batch=7');
  });
});

describe('ImportBatchScreen — 고른 파일을 준비해 담기', () => {
  const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  const png = (...content: number[]) =>
    new File([new Uint8Array([...PNG_SIGNATURE, ...content])], 'a.png');
  const GIF = new File(['GIF89a'], 'a.gif');
  const upload = vi.fn<typeof importApi.uploadImage>();
  const createBatch = vi.fn<typeof importApi.createImageBatch>();

  beforeEach(() => {
    // jsdom 은 dialog 의 showModal · close, 이미지 디코더, blob 주소가 없다
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.open = false;
    });
    vi.stubGlobal('createImageBitmap', () =>
      Promise.resolve({ width: 800, height: 600, close: () => {} }),
    );
    let previewCount = 0;
    URL.createObjectURL = vi.fn(() => {
      previewCount += 1;
      return `blob:http://localhost/${previewCount}`;
    });
    URL.revokeObjectURL = vi.fn();
    upload.mockReset().mockResolvedValue({ alreadySaved: false, imageId: '1' });
    // 담기 응답은 기다리게 둔다 — 올리는 중까지만 본다
    createBatch.mockReset().mockReturnValue(new Promise(() => {}));
    vi.spyOn(importApi, 'uploadImage').mockImplementation(upload);
    vi.spyOn(importApi, 'createImageBatch').mockImplementation(createBatch);
  });
  afterEach(async () => {
    // 닫은 창의 `history.back()` 은 늦게 끝난다 — 다음 시험의 창을 닫지 않게 기다린다
    await new Promise((resolve) => setTimeout(resolve, 20));
    vi.unstubAllGlobals();
  });

  const wait = () =>
    act(() => new Promise<void>((resolve) => setTimeout(resolve, 80)));
  const press = (name: string) =>
    fireEvent.click(screen.getByRole('button', { name }));

  async function pick(files: File[], imageLimit = count(0, 50)) {
    const queryClient = await renderScreen({ current: null });
    queryClient.setQueryData(itemQueries.limits().queryKey, {
      ...limits,
      saveByType: { link: count(1, 500), image: imageLimit },
      imageBatchMax: 20,
    });
    fireEvent.change(screen.getByLabelText('담을 이미지'), {
      target: { files },
    });
    await wait();
    return queryClient;
  }

  it('준비하는 동안 고른 개수와 몇 장을 준비했는지 보이고, 끝나면 이어서 담는다', async () => {
    let decoded = 0;
    let finishDecoding: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      finishDecoding = resolve;
    });
    vi.stubGlobal('createImageBitmap', async () => {
      decoded += 1;
      if (decoded > 1) await held;
      return { width: 800, height: 600, close: () => {} };
    });
    await pick([png(1), png(2), png(3)]);
    expect(heading()).toHaveTextContent(/^이미지 3개를 담고 있어요$/);
    expect(progress()).toHaveTextContent('준비 중 1/3');
    expect(upload).not.toHaveBeenCalled();

    finishDecoding();
    await wait();
    expect(progress()).toHaveTextContent('0% 완료');
    expect(upload).toHaveBeenCalledTimes(3);
    expect(createBatch).toHaveBeenCalledOnce();
  });

  it('담을 수 없거나 읽지 못한 이미지만 빼고 담으며 몇 개를 뺐는지 알린다', async () => {
    const unreadable = png(9);
    unreadable.arrayBuffer = () =>
      Promise.reject(new DOMException('', 'NotReadableError'));
    await pick([png(1), GIF, unreadable, png(2)]);
    expect(heading()).toHaveTextContent(/^이미지 2개를 담고 있어요$/);
    expect(
      screen.getByText('담을 수 없는 이미지 2개는 제외했어요.'),
    ).toBeInTheDocument();
    expect(upload).toHaveBeenCalledTimes(2);
  });

  it('모두 담을 수 없으면 담지 못했다고 알리되, 다시 하라고 하지 않는다', async () => {
    await pick([GIF, GIF]);
    expect(heading()).toHaveTextContent('이미지를 담지 못했어요');
    expect(
      screen.queryByText('잠시 후 다시 시도해 주세요.'),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('담을 수 없는 이미지 2개는 제외했어요.'),
    ).toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
  });

  it('다시 고르면 앞에서 준비한 것을 세지 않는다', async () => {
    await pick([GIF, GIF]);
    vi.stubGlobal('createImageBitmap', () => new Promise(() => {}));
    fireEvent.change(screen.getByLabelText('담을 이미지'), {
      target: { files: [png(1), png(2), png(3)] },
    });
    await wait();
    expect(progress()).toHaveTextContent('준비 중 0/3');
  });

  it('담을 수 있는 장수를 넘으면 준비하기 전에 뺄 것을 고르고, 남긴 것만 준비해 담는다', async () => {
    const decode = vi.fn(() =>
      Promise.resolve({ width: 800, height: 600, close: () => {} }),
    );
    vi.stubGlobal('createImageBitmap', decode);
    const files = [png(1), GIF, png(2), png(1)];
    const reads = files.map((file) => vi.spyOn(file, 'arrayBuffer'));
    await pick(files, count(47, 50));
    // 담을 수 없는 것과 같은 것도 준비해야 알 수 있어 고른 장수 그대로 센다
    expect(
      screen.getByRole('dialog', {
        name: '이미지 4개 중 1개 이상 제외해 주세요',
      }),
    ).toBeInTheDocument();
    expect(decode).not.toHaveBeenCalled();

    press('3번째 이미지 제외');
    press('3개 담기');
    await wait();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(heading()).toHaveTextContent(
      '중복 1개를 제외한 이미지 1개를 담고 있어요',
    );
    expect(
      screen.getByText('담을 수 없는 이미지 1개는 제외했어요.'),
    ).toBeInTheDocument();
    expect(decode).toHaveBeenCalledTimes(2);
    expect(upload).toHaveBeenCalledOnce();
    for (const read of reads) expect(read).toHaveBeenCalledOnce();
    for (const file of files)
      expect(URL.createObjectURL).not.toHaveBeenCalledWith(file);
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(4);
    expect(window.history.state).not.toMatchObject({ modalDialog: true });
    expect(back).not.toHaveBeenCalled();
  });

  const item = (order: number) =>
    screen.getByRole('button', { name: `${order}번째 이미지 제외` });
  /** 브라우저가 그 칸의 그림을 그리지 못한다 */
  const failToDraw = (order: number) => {
    const preview = item(order).querySelector('img');
    if (preview === null) throw new Error('미리보기가 없다');
    fireEvent.error(preview);
  };

  it('브라우저가 그리지 못하는 이미지는 변환해 보이고, 담을 때 다시 변환하지 않는다', async () => {
    let finish: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const decode = vi.fn(async () => {
      await held;
      return { width: 800, height: 600, close: () => {} };
    });
    vi.stubGlobal('createImageBitmap', decode);
    await pick([png(1), png(2), png(3)], count(48, 50));
    failToDraw(1);
    await wait();
    // 변환하는 동안에도 고를 수 있다
    expect(item(1).querySelector('img')).toBeNull();
    press('1번째 이미지 제외');
    expect(item(1)).toHaveAttribute('aria-pressed', 'true');
    press('1번째 이미지 제외');

    finish();
    await wait();
    expect(item(1).querySelector('img')).not.toBeNull();
    expect(decode).toHaveBeenCalledOnce();

    press('3번째 이미지 제외');
    press('2개 담기');
    await wait();
    expect(upload).toHaveBeenCalledTimes(2);
    expect(decode).toHaveBeenCalledTimes(2);
  });

  it('변환이 끝나기 전에 담아도 이어서 담고, 차례를 기다리던 것도 빠뜨리지 않는다', async () => {
    let finish: () => void = () => {};
    const held = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const decode = vi.fn(async () => {
      await held;
      return { width: 800, height: 600, close: () => {} };
    });
    vi.stubGlobal('createImageBitmap', decode);
    await pick([png(1), png(2), png(3)], count(48, 50));
    failToDraw(1);
    failToDraw(2);
    await wait();
    press('3번째 이미지 제외');
    press('2개 담기');
    await wait();
    expect(progress()).toHaveTextContent('준비 중 0/2');

    finish();
    await wait();
    expect(upload).toHaveBeenCalledTimes(2);
    expect(decode).toHaveBeenCalledTimes(2);
  });

  it('미리보기로 시작한 준비가 담은 뒤에 실패해도 한 번 더 준비해 담는다', async () => {
    let fail: () => void = () => {};
    vi.spyOn(crypto.subtle, 'digest').mockImplementationOnce(
      () =>
        new Promise((_, reject) => {
          fail = () => reject(new Error('실패'));
        }),
    );
    await pick([png(1), png(2)], count(49, 50));
    failToDraw(1);
    await wait();
    press('2번째 이미지 제외');
    press('1개 담기');
    await wait();
    expect(upload).not.toHaveBeenCalled();

    fail();
    await wait();
    expect(upload).toHaveBeenCalledOnce();
  });

  it('변환해도 그리지 못하면 되풀이하지 않고 자리 표시를 둔다', async () => {
    const decode = vi.fn(() =>
      Promise.resolve({ width: 800, height: 600, close: () => {} }),
    );
    vi.stubGlobal('createImageBitmap', decode);
    await pick([png(1), png(2)], count(49, 50));
    failToDraw(1);
    await wait();
    failToDraw(1);
    await wait();
    expect(item(1).querySelector('img')).toBeNull();
    expect(decode).toHaveBeenCalledOnce();
  });

  it('미리보기를 읽지 못한 이미지도 고를 수 있고, 남기면 담을 수 없는 것으로 뺀다', async () => {
    const unreadable = png(9);
    unreadable.arrayBuffer = () =>
      Promise.reject(new DOMException('', 'NotReadableError'));
    await pick([unreadable, png(1), png(2)], count(48, 50));
    press('3번째 이미지 제외');
    press('2개 담기');
    await wait();
    expect(heading()).toHaveTextContent(/^이미지 1개를 담고 있어요$/);
    expect(
      screen.getByText('담을 수 없는 이미지 1개는 제외했어요.'),
    ).toBeInTheDocument();
  });

  it('서버가 한 번에 받는 장수를 넘어도 빼게 한다', async () => {
    const queryClient = await renderScreen({ current: null });
    queryClient.setQueryData(itemQueries.limits().queryKey, {
      ...limits,
      imageBatchMax: 1,
    });
    fireEvent.change(screen.getByLabelText('담을 이미지'), {
      target: { files: [png(1), png(2)] },
    });
    await wait();
    expect(screen.getByRole('button', { name: '2개 담기' })).toBeDisabled();
  });

  it('뺄 것을 고르다 나가면 담지 않고 보던 화면에 그대로 있다', async () => {
    window.history.pushState(null, '');
    await pick([png(1), png(2)], count(49, 50));
    press('1번째 이미지 제외');
    press('뒤로 가기');
    press('나가기');
    await wait();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(window.history.state).not.toMatchObject({ modalDialog: true });
    expect(back).not.toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2);
    expect(upload).not.toHaveBeenCalled();
  });

  it('미리보기를 읽는 중에 나가면 남은 파일은 읽지 않는다', async () => {
    const [first, second] = [png(1), png(2)];
    let finish: () => void = () => {};
    first.arrayBuffer = () =>
      new Promise((resolve) => {
        finish = () => resolve(new ArrayBuffer(0));
      });
    const readSecond = vi.spyOn(second, 'arrayBuffer');
    await pick([first, second], count(49, 50));
    press('뒤로 가기');
    await wait();
    finish();
    await wait();
    expect(readSecond).not.toHaveBeenCalled();
  });
});

describe('ImportBatchScreen — 링크 담기', () => {
  const links: SaveLinksInput = {
    urls: ['https://a.com', 'https://b.com'],
    source: 'KAKAO_TALK',
  };

  it('링크를 보내는 동안에는 고른 개수로 링크를 담고 있다고 보인다', async () => {
    await renderScreen({
      current: null,
      links,
      save: () => new Promise(() => {}),
    });
    expect(heading()).toHaveTextContent(/^링크 2개를 담고 있어요$/);
    expect(progress()).toHaveTextContent('0% 완료');
  });

  it('링크를 담지 못하면 링크라고 알린다', async () => {
    await renderScreen({
      current: null,
      links,
      save: () => Promise.reject(new Error('실패')),
    });
    expect(heading()).toHaveTextContent('링크를 담지 못했어요');
    expect(screen.getByText('담지 못한 링크')).toBeInTheDocument();
    expect(screen.getByText('2개')).toBeInTheDocument();
  });

  it('링크가 모두 이미 담은 것이면 [다른 파일 고르기]로 가져올 곳을 연다', async () => {
    HTMLDialogElement.prototype.showModal = vi.fn(function (
      this: HTMLDialogElement,
    ) {
      this.open = true;
    });
    await renderScreen({
      current: null,
      links,
      save: () => Promise.resolve({ kind: 'allDuplicate' }),
    });
    expect(heading()).toHaveTextContent('새로 담을 링크가 없어요');
    fireEvent.click(screen.getByRole('button', { name: '다른 파일 고르기' }));
    expect(
      screen.getByRole('dialog', { name: '어디서 가져올까요?' }),
    ).toBeInTheDocument();
  });

  it('확인이 필요한 정보가 있으면 이번에 담은 것만 모은 목록으로 잇고, 모두 해결하면 그 줄을 뺀다', async () => {
    const receive = (retry: number, memo: number) => ({
      pages: [{ counts: { retry, memo }, items: [], nextCursor: null }],
      pageParams: [null],
    });
    vi.spyOn(collectionApi, 'getAttentionItems').mockRejectedValue(
      new Error('실패'),
    );
    const queryClient = await renderScreen({
      current: {
        ...batch,
        type: 'LINK',
        status: 'DONE',
        finishedCount: 214,
        attentionCount: 3,
      },
    });
    // 목록의 개수를 받지 못하면 담기가 준 개수를 보인다
    const link = screen.getByRole('link', { name: '확인이 필요한 링크 3개' });
    expect(link).toHaveAttribute('href', '/collection/attention?batch=7');
    expect(screen.getByText('담은 링크')).toBeInTheDocument();

    act(() => {
      queryClient.setQueryData(
        collectionKeys.attention('RETRY', 7),
        receive(1, 1),
      );
    });
    await flush();
    expect(link).toHaveAccessibleName('확인이 필요한 링크 2개');

    act(() => {
      queryClient.setQueryData(
        collectionKeys.attention('RETRY', 7),
        receive(0, 0),
      );
    });
    await flush();
    expect(link).not.toBeInTheDocument();
    expect(screen.getByText('담은 링크')).toBeInTheDocument();
  });
});
