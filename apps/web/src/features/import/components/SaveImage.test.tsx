// 잡으려는 실패: 이미지를 준비하는 동안 메모를 못 쓰거나 [담기]가 눌리는 것, 담을 수 없는 이미지인데 까닭을 알리지 않거나 쓰던 메모를 잃는 것,
// 여러 장을 준비하는 중에 화면을 떠났는데 담기가 시작되는 것, 시트 안에서 다시 고르다 막히면 앞 이미지까지 잃는 것,
// 이미지를 뺐는데 담을 수 있거나 메모까지 사라지는 것, 이미 담은 이미지인데 메모를 다 쓴 뒤에야 알리는 것,
// 닫은 뒤 늦게 온 올리기 결과가 창을 띄우는 것, 저장에 실패하면 이미지 · 메모를 잃거나 알림이 내려가지 않는 것,
// 한도를 다 썼거나 동의를 철회했는데 사진첩이 열리는 것, 빼거나 닫은 이미지가 끝까지 올라가는 것,
// 실패한 올리기를 쥐고 있어 [담기]를 눌러도 계속 실패하는 것,
// 여러 장을 골랐는데 한 장만 담거나 담을 수 없는 이미지 때문에 나머지까지 못 담는 것, 시트에서 다시 고를 때 여러 장이 골라지는 것,
// 남은 개수나 서버가 한 번에 받는 장수보다 많이 골랐는데 그대로 넘어가는 것, 같은 이미지를 따로 세어 담을 수 있는데도 빼라고 하거나 뺀 중복을 알리지 못하는 것,
// 제외 화면을 닫은 뒤 방문 기록이 남아 다음 뒤로 가기가 헛눌리는 것
import { Activity, createRef } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getCurrentBatchSchema } from '@/features/import/api/get-current-batch.schema';
import type { UploadImageResult } from '@/features/import/api/upload-image.schema';
import {
  SaveImage,
  type SaveImageHandle,
} from '@/features/import/components/SaveImage';
import type { PreparedImage } from '@/features/import/import-image';
import type { SavePickedImageResult } from '@/features/import/import-queries';
import { myInfoSchema } from '@/features/member/api/get-my-info.schema';
import { memberQueries } from '@/features/member/member-queries';
import { ApiError } from '@/lib/api/api-error';
import { getImportLimitsSchema } from '@/lib/api/get-import-limits.schema';
import { importKeys } from '@/lib/query/item-cache-keys';
import { itemQueries } from '@/lib/query/item-queries';

interface SaveCallbacks {
  onSuccess: (result: SavePickedImageResult) => void;
  onError: (error: Error) => void;
}

const { upload, save } = vi.hoisted(() => ({
  upload:
    vi.fn<(input: { signal: AbortSignal }) => Promise<UploadImageResult>>(),
  save: vi.fn<(input: unknown, callbacks: SaveCallbacks) => void>(),
}));

// 뮤테이션 훅만 흉내 낸다(C-35)
vi.mock('@/features/import/import-queries', async (importOriginal) => ({
  ...(await importOriginal<
    typeof import('@/features/import/import-queries')
  >()),
  useUploadImage: () => ({ mutateAsync: upload }),
  useSavePickedImage: () => ({ isPending: false, mutate: save }),
}));

const RESET_AT = '2026-12-28T00:00:00+09:00';
const count = (used: number) => ({ used, limit: 20, resetAt: RESET_AT });

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG = new File([new Uint8Array(PNG_SIGNATURE)], 'a.png');
const OTHER_PNG = new File([new Uint8Array([...PNG_SIGNATURE, 1])], 'b.png');
const GIF = new File(['GIF89a'], 'a.gif');

const onSaved = vi.fn();
const onPickFailed = vi.fn();
const onPickMany =
  vi.fn<(images: PreparedImage[], rejectedCount: number) => void>();
const onDuplicate = vi.fn();
const onConsentRequired = vi.fn();
let openPicker = vi.fn();

beforeEach(() => {
  // jsdom 은 dialog 의 showModal · close, 이미지 디코더, ResizeObserver, blob 주소가 없다
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement,
  ) {
    this.open = true;
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false;
  });
  vi.stubGlobal('createImageBitmap', () =>
    Promise.resolve({ width: 800, height: 600, close: () => {} }),
  );
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  URL.createObjectURL = vi.fn(() => 'blob:http://localhost/preview');
  URL.revokeObjectURL = vi.fn();
  openPicker = vi.fn();
  vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(openPicker);
  upload.mockResolvedValue({ alreadySaved: false, imageId: 'img' });
});

afterEach(async () => {
  vi.useRealTimers();
  // 닫은 시트의 `history.back()` 은 늦게 끝난다 — 다음 시험이 연 시트를 닫지 않게 기다린다
  await new Promise((resolve) => setTimeout(resolve, 20));
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const mock of [
    upload,
    save,
    onSaved,
    onPickFailed,
    onPickMany,
    onDuplicate,
    onConsentRequired,
  ])
    mock.mockReset();
});

function renderSaveImage({
  used = 0,
  aiTransferAgreed = true,
  savingMany = false,
  imageBatchMax = 20,
} = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  });
  if (savingMany)
    queryClient.setQueryData(
      importKeys.currentBatch,
      getCurrentBatchSchema.parse({
        batch: {
          batchId: 1,
          type: 'LINK',
          status: 'PROCESSING',
          totalCount: 2,
          finishedCount: 0,
          failedCount: 0,
          attentionCount: 0,
          createdAt: '2026-12-28T03:00:00Z',
        },
      }),
    );
  queryClient.setQueryData(
    itemQueries.limits().queryKey,
    getImportLimitsSchema.parse({
      save: count(0),
      retry: count(0),
      reclassify: count(0),
      saveByType: { link: count(0), image: count(used) },
      imageBatchMax,
    }),
  );
  queryClient.setQueryData(
    memberQueries.me().queryKey,
    myInfoSchema.parse({
      memberId: 1,
      nickname: '현영',
      loginProvider: 'KAKAO',
      email: null,
      joinedAt: '2026-11-20T01:00:00Z',
      termsAgreementRequired: false,
      aiTransferAgreed,
    }),
  );
  const ref = createRef<SaveImageHandle>();
  // Next 는 떠난 화면을 지우지 않고 `<Activity>` 로 숨긴다
  const view = (mode: 'visible' | 'hidden') => (
    <QueryClientProvider client={queryClient}>
      <Activity mode={mode}>
        <SaveImage
          ref={ref}
          onSaved={onSaved}
          onPickFailed={onPickFailed}
          onPickMany={onPickMany}
          onDuplicate={onDuplicate}
          onConsentRequired={onConsentRequired}
        />
      </Activity>
    </QueryClientProvider>
  );
  const { rerender } = render(view('visible'));
  const start = () =>
    act(() => {
      if (ref.current !== null) ref.current.start();
    });
  return Object.assign(start, { leave: () => rerender(view('hidden')) });
}

/** 이미지 디코더를 멈춰 두고, 이어 갈 함수를 준다 */
function holdDecoding() {
  let release: () => void = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal('createImageBitmap', async () => {
    await held;
    return { width: 800, height: 600, close: () => {} };
  });
  return () =>
    act(async () => {
      release();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
}

const fileInput = () => screen.getByLabelText<HTMLInputElement>('담을 이미지');

async function pick(...files: File[]) {
  const input = fileInput();
  await act(async () => {
    fireEvent.change(input, {
      target: { files },
    });
    // 파일 읽기 · 해시는 마이크로태스크로 끝나지 않는다
    await new Promise((resolve) => setTimeout(resolve, 50));
  });
}

const sheet = () => screen.queryByRole('dialog', { name: '이미지로 담기' });
const memoBox = () => screen.getByRole('textbox', { name: '메모' });
const saveButton = () => screen.getByRole('button', { name: '담기' });
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const writeMemo = (value: string) =>
  fireEvent.change(memoBox(), { target: { value } });

describe('SaveImage — 여러 장', () => {
  it('두 장 이상 고르면 시트 없이 고른 순서대로 넘긴다', async () => {
    renderSaveImage();
    await pick(PNG, OTHER_PNG);
    await waitFor(() => expect(onPickMany).toHaveBeenCalledOnce());
    expect(sheet()).not.toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
    expect(onPickFailed).not.toHaveBeenCalled();
    const [images] = onPickMany.mock.calls[0];
    expect(images.map(({ image }) => image.size)).toEqual([
      PNG.size,
      OTHER_PNG.size,
    ]);
  });

  it('담을 수 없는 이미지만 빼고 몇 개를 뺐는지 알린다', async () => {
    renderSaveImage();
    await pick(GIF, PNG, GIF);
    await waitFor(() => expect(onPickMany).toHaveBeenCalled());
    // 화면을 옮기므로 옮긴 화면이 알린다. 한 장만 남아도 처음 고른 수대로 여러 장으로 담는다
    expect(onPickFailed).not.toHaveBeenCalled();
    expect(onPickMany).toHaveBeenCalledExactlyOnceWith(
      [expect.objectContaining({ image: expect.any(Blob) })],
      2,
    );
  });

  it('모두 담을 수 없으면 알리기만 하고 넘기지 않는다', async () => {
    renderSaveImage();
    await pick(GIF, GIF);
    expect(onPickFailed).toHaveBeenCalledExactlyOnceWith(
      '담을 수 없는 이미지 2개는 제외했어요.',
    );
    expect(onPickMany).not.toHaveBeenCalled();
  });

  it('이번 주 남은 개수보다 많으면 뺄 이미지를 고른 뒤 나머지만 넘긴다', async () => {
    URL.createObjectURL = vi
      .fn()
      .mockReturnValueOnce('blob:http://localhost/1')
      .mockReturnValueOnce('blob:http://localhost/2');
    renderSaveImage({ used: 19 });
    await pick(PNG, GIF, OTHER_PNG);
    expect(onPickMany).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', {
        name: '이미지 2개 중 1개 이상 제외해 주세요',
      }),
    ).toBeInTheDocument();
    // 화면을 덮으므로 부모 대신 이 화면이 알린다
    expect(onPickFailed).not.toHaveBeenCalled();
    expect(
      screen.getByText('담을 수 없는 이미지 1개는 제외했어요.'),
    ).toBeInTheDocument();
    press('1번째 이미지 제외');
    press('1개 담기');
    // 쌓은 방문 기록을 걷은 뒤에 넘긴다
    await waitFor(() => expect(onPickMany).toHaveBeenCalledOnce());
    const [images, rejectedCount] = onPickMany.mock.calls[0];
    expect(images).toHaveLength(1);
    // 이미 이 화면에서 알렸다
    expect(rejectedCount).toBe(0);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:http://localhost/2');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('남은 개수가 넉넉해도 서버가 한 번에 받는 장수를 넘으면 빼게 한다', async () => {
    renderSaveImage({ imageBatchMax: 1 });
    await pick(PNG, OTHER_PNG);
    expect(
      screen.getByRole('dialog', {
        name: '이미지 2개 중 1개 이상 제외해 주세요',
      }),
    ).toBeInTheDocument();
    expect(onPickMany).not.toHaveBeenCalled();
  });

  it('같은 이미지는 한 장으로 세어, 남은 개수 안이면 빼라고 하지 않는다', async () => {
    renderSaveImage({ used: 18 });
    await pick(PNG, OTHER_PNG, PNG);
    // 담는 쪽이 뺀 중복을 알리게 고른 것은 그대로 넘긴다
    await waitFor(() => expect(onPickMany).toHaveBeenCalledOnce());
    expect(onPickMany.mock.calls[0][0]).toHaveLength(3);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('합쳐도 넘으면 같은 이미지는 한 번만 보이고, 남긴 것의 중복은 함께 넘긴다', async () => {
    URL.createObjectURL = vi
      .fn()
      .mockReturnValueOnce('blob:http://localhost/1')
      .mockReturnValueOnce('blob:http://localhost/2');
    renderSaveImage({ used: 19 });
    await pick(PNG, OTHER_PNG, PNG, OTHER_PNG, PNG);
    await screen.findByRole('dialog', {
      name: '이미지 2개 중 1개 이상 제외해 주세요',
    });
    press('2번째 이미지 제외');
    press('1개 담기');
    await waitFor(() => expect(onPickMany).toHaveBeenCalledOnce());
    const [images] = onPickMany.mock.calls[0];
    expect(images.map(({ image }) => image.size)).toEqual([
      PNG.size,
      PNG.size,
      PNG.size,
    ]);
  });

  it('제외 화면을 닫으면 쌓은 방문 기록도 걷는다', async () => {
    renderSaveImage({ used: 19 });
    await pick(PNG, OTHER_PNG);
    press('1번째 이미지 제외');
    expect(window.history.state).toMatchObject({ modalDialog: true });
    press('뒤로 가기');
    press('나가기');
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(window.history.state).not.toMatchObject({ modalDialog: true });
    expect(onPickMany).not.toHaveBeenCalled();
  });

  it('준비하는 중에 화면을 떠나면 담지 않는다', async () => {
    const finishDecoding = holdDecoding();
    const { leave } = renderSaveImage();
    await pick(PNG, OTHER_PNG);
    leave();
    await finishDecoding();
    expect(onPickMany).not.toHaveBeenCalled();
  });

  it('한 번에 담는 중에는 한 장만 고른다', () => {
    const start = renderSaveImage({ savingMany: true });
    start();
    expect(fileInput().multiple).toBe(false);
  });

  it('처음에는 여러 장, 시트에서 다시 고를 때는 한 장만 고른다', async () => {
    const start = renderSaveImage();
    start();
    expect(fileInput().multiple).toBe(true);
    await pick(PNG);
    press('이미지 빼기');
    press('이미지 고르기');
    expect(fileInput().multiple).toBe(false);
  });
});

describe('SaveImage', () => {
  it('고르면 시트를 열고 이미지 한도에서 남은 개수를 보인다', async () => {
    renderSaveImage({ used: 3 });
    await pick(PNG);
    expect(sheet()).toBeInTheDocument();
    expect(screen.getByText('남은 개수 17')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '고른 이미지' })).toHaveAttribute(
      'src',
      'blob:http://localhost/preview',
    );
  });

  it('준비하는 동안 메모를 쓸 수 있고, 준비되면 [담기]가 켜진다', async () => {
    const finishDecoding = holdDecoding();
    renderSaveImage();
    await pick(PNG);
    expect(screen.getByText('불러오는 중')).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
    writeMemo('부산 여행');

    await finishDecoding();
    expect(screen.queryByText('불러오는 중')).not.toBeInTheDocument();
    expect(saveButton()).toBeEnabled();
    expect(memoBox()).toHaveValue('부산 여행');
  });

  it('준비하는 중에 이미지를 빼면 늦게 준비된 이미지를 버린다', async () => {
    const finishDecoding = holdDecoding();
    renderSaveImage();
    await pick(PNG);
    press('이미지 빼기');
    await finishDecoding();
    expect(
      screen.getByRole('button', { name: '이미지 고르기' }),
    ).toBeInTheDocument();
    expect(upload).not.toHaveBeenCalled();
  });

  it('처음 고른 이미지를 담을 수 없으면 시트에서 까닭을 알리고 다시 고르게 한다', async () => {
    renderSaveImage();
    await pick(GIF);
    expect(screen.getByText('GIF는 담을 수 없어요.')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: '이미지 고르기' }),
    ).toBeInTheDocument();
    expect(saveButton()).toBeDisabled();
  });

  it('이미지를 빼면 담을 수 없고, 다시 고르다 막혀도 메모가 남는다', async () => {
    renderSaveImage();
    await pick(PNG);
    writeMemo('부산 여행');
    press('이미지 빼기');
    expect(saveButton()).toBeDisabled();
    expect(memoBox()).toHaveValue('부산 여행');

    await pick(GIF);
    expect(screen.getByText('GIF는 담을 수 없어요.')).toBeInTheDocument();
    expect(onPickFailed).not.toHaveBeenCalled();

    await pick(PNG);
    expect(saveButton()).toBeEnabled();
    expect(memoBox()).toHaveValue('부산 여행');
  });

  it('이미 담은 이미지면 [담기]를 누르기 전에 시트를 닫고 알린다', async () => {
    upload.mockResolvedValue({ alreadySaved: true, savedItemId: 7 });
    renderSaveImage();
    await pick(PNG);
    expect(sheet()).not.toBeInTheDocument();
    expect(onDuplicate).toHaveBeenCalledExactlyOnceWith({
      itemId: 7,
      previewUrl: 'blob:http://localhost/preview',
    });
  });

  it('닫은 뒤에 온 올리기 결과는 버린다', async () => {
    let finish: (result: UploadImageResult) => void = () => {};
    upload.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    renderSaveImage();
    await pick(PNG);
    press('취소');
    await act(async () => finish({ alreadySaved: true, savedItemId: 7 }));
    expect(onDuplicate).not.toHaveBeenCalled();
  });

  it.each(['이미지 빼기', '취소'])(
    '올리는 중에 [%s]를 누르면 올리기를 멈춘다',
    async (name) => {
      upload.mockReturnValue(new Promise(() => {}));
      renderSaveImage();
      await pick(PNG);
      const { signal } = upload.mock.calls[0][0];
      expect(signal.aborted).toBe(false);
      press(name);
      expect(signal.aborted).toBe(true);
    },
  );

  it('고를 때 올리지 못했으면 [담기]가 새로 올리게 넘긴다', async () => {
    upload.mockRejectedValue(new Error('끊김'));
    renderSaveImage();
    await pick(PNG);
    fireEvent.click(saveButton());
    expect(save.mock.calls[0][0]).toMatchObject({ uploading: null });
  });

  it('담으면 시트를 닫고 알리고, 다시 고르면 메모가 비어 있다', async () => {
    save.mockImplementation((_input, { onSuccess }) =>
      onSuccess({ kind: 'saved', imageLimit: count(1) }),
    );
    renderSaveImage();
    await pick(PNG);
    writeMemo('부산 여행');
    fireEvent.click(saveButton());
    expect(save.mock.calls[0][0]).toMatchObject({ memo: '부산 여행' });
    expect(sheet()).not.toBeInTheDocument();
    expect(onSaved).toHaveBeenCalledOnce();

    await pick(PNG);
    expect(memoBox()).toHaveValue('');
  });

  it('저장 실패 알림은 3초 뒤 저절로 내려간다', async () => {
    save.mockImplementation((_input, { onError }) =>
      onError(new Error('끊김')),
    );
    renderSaveImage();
    await pick(PNG);
    vi.useFakeTimers();
    fireEvent.click(saveButton());
    act(() => vi.advanceTimersByTime(2_900));
    expect(screen.getByRole('status')).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(100));
    // 사라지는 모션
    act(() => vi.advanceTimersByTime(200));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('저장에 실패하면 이미지 · 메모를 두고 알린다', async () => {
    save.mockImplementation((_input, { onError }) =>
      onError(new Error('끊김')),
    );
    renderSaveImage();
    await pick(PNG);
    writeMemo('부산 여행');
    fireEvent.click(saveButton());
    expect(
      screen.getByText('이미지를 저장하지 못했어요. 다시 시도해주세요.'),
    ).toBeInTheDocument();
    expect(memoBox()).toHaveValue('부산 여행');
    expect(saveButton()).toBeEnabled();
  });

  it('담는 사이 한도가 찼으면 한도 안내 창을 띄운다', async () => {
    save.mockImplementation((_input, { onError }) =>
      onError(
        new ApiError({
          kind: 'http',
          status: 429,
          code: 'ITEM_SAVE_LIMIT_EXCEEDED',
          message: '',
          url: '',
        }),
      ),
    );
    renderSaveImage();
    await pick(PNG);
    fireEvent.click(saveButton());
    expect(
      screen.getByText('이번 주에 담을 수 있는 이미지를 모두 썼어요.'),
    ).toBeVisible();
  });

  it('한도를 다 썼으면 사진첩 대신 한도 안내 창을 연다', () => {
    const start = renderSaveImage({ used: 20 });
    start();
    expect(openPicker).not.toHaveBeenCalled();
    expect(
      screen.getByRole('dialog', {
        name: '이번 주에 담을 수 있는 이미지를 모두 썼어요.',
      }),
    ).toBeInTheDocument();
  });

  it('동의를 철회했으면 사진첩을 열지 않고 알린다', () => {
    const start = renderSaveImage({ aiTransferAgreed: false });
    start();
    expect(openPicker).not.toHaveBeenCalled();
    expect(onConsentRequired).toHaveBeenCalledOnce();
  });

  it('막힐 까닭이 없으면 사진첩을 연다', () => {
    const start = renderSaveImage();
    start();
    expect(openPicker).toHaveBeenCalledOnce();
  });
});
