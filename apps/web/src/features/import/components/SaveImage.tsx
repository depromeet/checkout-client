'use client';

/**
 * 이미지로 담기 — 시안 `IMPORT-09 · 하나씩 담기`(4694:10839 · 5221:13482), PRD IMPORT-09.
 * 부모가 `ref` 의 `start()` 로 사진첩을 연다. 두 장 이상 고르면 메모 없이 담는 것이라 시트를 열지 않고 부모에게 넘긴다(`onPickMany`). 이번 주 남은 개수보다 많으면 뺄 이미지를 먼저 고르게 한다(`ImageExclusionScreen`). 한 장을 고르면 바로 시트를 열어 메모를 쓰게 하고, 그동안 뒤에서 검사 · 변환하고 올린다. 이미지가 준비돼야 [담기]가 켜진다(디자인 답변) —
 * 올려야 이미 담은 이미지인지 알 수 있고, [담기]를 누를 때 기다리는 시간도 준다. 저장물은 [담기]를 눌러야 생긴다.
 * 고를 때 올리지 못한 것은 따로 알리지 않는다 — [담기]가 다시 올리고, 그래도 안 되면 그때 알린다.
 * 빼거나 닫은 이미지의 올리기는 멈춘다 — 담지 않을 사진이 데이터를 쓰고 서버에 남지 않게 한다.
 * 담는 중에는 닫지 않는다(`SaveLinkSheet` 와 같다). 닫을 때 비우면 내려가는 동안 빈 칸이 비쳐, 새로 고를 때 비운다.
 */
import {
  type ChangeEvent,
  type Ref,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { BottomSheet } from '@/components/bottom-sheet/BottomSheet';
import { Button } from '@/components/button/Button';
import { leaveModalHistory } from '@/components/dialog/useModalHistory';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import { TextArea } from '@/components/text-area/TextArea';
import { Toast } from '@/components/toast/Toast';
import type { UploadImageResult } from '@/features/import/api/upload-image.schema';
import {
  ImageExclusionScreen,
  type ImagePreview,
} from '@/features/import/components/ImageExclusionScreen';
import { ImageLimitDialog } from '@/features/import/components/ImageLimitDialog';
import { ImagePickerSlot } from '@/features/import/components/ImagePickerSlot';
import { SaveLimitLabel } from '@/features/import/components/SaveLimitLabel';
import { SheetToast } from '@/features/import/components/SheetToast';
import {
  type PreparedImage,
  prepareImage,
  prepareImages,
} from '@/features/import/import-image';
import {
  isSavingMany,
  useSavePickedImage,
  useUploadImage,
} from '@/features/import/import-queries';
import {
  IMAGE_REJECT_MESSAGE,
  IMAGE_SAVE_FAILED_MESSAGE,
  imagesExcludedMessage,
  isMemoAtLimit,
  maxImagesAtOnce,
  MEMO_LIMIT_MESSAGE,
  MEMO_MAX_LENGTH,
  toSaveErrorKind,
  uniqueImages,
} from '@/features/import/utils';
import {
  memberQueries,
  useRefetchMeOnConsentBlock,
} from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { itemQueries } from '@/lib/query/item-queries';
import { isLimitUsedUp } from '@/lib/query/utils';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

const TITLE = '이미지로 담기';

// PC 의 파일 창은 `image/*` 만으로는 HEIC 를 숨길 수 있어 확장자를 함께 적는다. GIF 는 골라야 담을 수 없다고 알릴 수 있다
const ACCEPT = 'image/*,.heic,.heif';

export interface SaveImageHandle {
  /** 사진첩을 연다. 브라우저가 막지 않게 누른 자리에서 바로 부른다 */
  start: () => void;
  /** 준비 중인 이미지를 버린다 — 부모가 다른 창을 연 뒤에 제외 화면이 겹쳐 뜨거나 담기가 시작되지 않게 한다 */
  cancelPick: () => void;
}

export interface DuplicateImage {
  itemId: number;
  /** 고른 이미지의 주소 — 같은 이미지라 기존 저장물의 썸네일로 쓴다 */
  previewUrl: string;
}

interface PickedImage {
  prepared: PreparedImage;
  previewUrl: string;
  /** 고르자마자 시작한 올리기. 실패했으면 null — [담기]가 새로 올린다 */
  uploading: Promise<UploadImageResult> | null;
}

/** 이번 주 남은 개수보다 많이 고른 이미지 */
interface OverLimitPick {
  /** 뺄 것을 고를 이미지 — 같은 이미지는 한 장만 보인다 */
  images: ImagePreview[];
  /** 고른 이미지 전부. 같은 이미지도 들어 있어, 담을 때 중복으로 뺀 장수를 알릴 수 있다 */
  picked: PreparedImage[];
  limit: number;
  rejectedCount: number;
}

interface SaveImageProps {
  ref: Ref<SaveImageHandle>;
  /** 새로 담았을 때 — 시트는 이 컴포넌트가 닫는다 */
  onSaved: () => void;
  /** 여러 장을 골랐는데 하나도 담을 수 없을 때 — 시트가 없어 부모가 알린다 */
  onPickFailed: (message: string) => void;
  /**
   * 두 장 이상 골랐을 때 — 담을 수 없는 이미지와 한도에 맞춰 제외한 이미지를 뺀 나머지를 고른 순서대로 준다.
   * 처음 고른 수로 갈라 한 장만 남아도 부르고, 남은 것이 없으면 부르지 않는다.
   * `rejectedCount` 는 담을 수 없어 뺐지만 아직 알리지 않은 장수 — 옮긴 화면이 알린다
   */
  onPickMany: (images: PreparedImage[], rejectedCount: number) => void;
  /** 이미 담은 이미지일 때 — 시트는 이 컴포넌트가 닫는다 */
  onDuplicate: (image: DuplicateImage) => void;
  /** 동의를 철회해 담을 수 없을 때 (COMMON-03) */
  onConsentRequired: () => void;
}

export function SaveImage({
  ref,
  onSaved,
  onPickFailed,
  onPickMany,
  onDuplicate,
  onConsentRequired,
}: SaveImageProps) {
  const queryClient = useQueryClient();
  const upload = useUploadImage();
  const save = useSavePickedImage();
  const refetchMeOnConsentBlock = useRefetchMeOnConsentBlock();
  const [open, setOpen] = useState(false);
  // 시트는 처음 고른 뒤부터 그린다 — 닫힐 때 내려가는 모습은 남아야 해 `open` 으로 가르지 않는다
  const [hasOpened, setHasOpened] = useState(false);
  const [picked, setPicked] = useState<PickedImage | null>(null);
  // 고른 한 장을 기기에서 검사 · 변환하는 중인지
  const [isPreparing, setIsPreparing] = useState(false);
  const [memo, setMemo] = useState('');
  const [isLimitDialogOpen, setIsLimitDialogOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [overLimit, setOverLimit] = useState<OverLimitPick | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // 마지막으로 고른 차례 — 다시 고르거나 닫은 뒤에 늦게 온 결과를 버린다
  const pickTurnRef = useRef(0);
  // 지금 올리는 이미지를 멈추는 손잡이
  const uploadAbortRef = useRef<AbortController | null>(null);
  const clearRejectedNotice = () =>
    setOverLimit((pick) =>
      pick === null ? pick : { ...pick, rejectedCount: 0 },
    );

  /** 이번 주 이미지 한도 — 아직 받지 못했거나 서버가 종류별 한도를 주지 않으면 null */
  const readImageLimit = () => {
    const limits = queryClient.getQueryData(itemQueries.limits().queryKey);
    if (limits === undefined || limits.saveByType === null) return null;
    return limits.saveByType.image;
  };

  /** 한 번에 담을 수 있는 장수 — 한도를 아직 받지 못했으면 null */
  const readMaxAtOnce = () => {
    const limits = queryClient.getQueryData(itemQueries.limits().queryKey);
    return limits === undefined ? null : maxImagesAtOnce(limits);
  };

  // 시트에서 다시 고를 때는 한 장만 고른다. 여는 자리에서 바로 바꿔야 해 props 로 두지 않는다
  const openPicker = ({ multiple }: { multiple: boolean }) => {
    if (inputRef.current === null) return;
    inputRef.current.multiple = multiple;
    inputRef.current.click();
  };

  // 누를 때 캐시만 본다 — 받기 전이면 고르게 두고, 막히면 서버의 403 · 429 로 안내한다
  const start = () => {
    const me = queryClient.getQueryData(memberQueries.me().queryKey);
    if (me !== undefined && isAiConsentWithdrawn(me)) {
      onConsentRequired();
      return;
    }
    const limit = readImageLimit();
    if (limit !== null && isLimitUsedUp(limit)) {
      setIsLimitDialogOpen(true);
      return;
    }
    // 한 번에 담는 중에는 한 장만 고른다(PRD 담기 메뉴)
    openPicker({ multiple: !isSavingMany(queryClient) });
  };
  const cancelPick = () => {
    pickTurnRef.current += 1;
    setIsPreparing(false);
  };
  useImperativeHandle(ref, () => ({ start, cancelPick }));

  useCloseOnHide(() => {
    // 다른 화면에 갔다 돌아오면 떠 있던 실패 토스트는 닫혀 있다(#170)
    setToast(null);
    clearRejectedNotice();
    // 여러 장을 준비하는 중에 떠나면 담지 않는다 — 담기 전에 나가면 담지 않는 링크 찾기와 같다(PRD IMPORT-08 예외).
    // 버리지 않으면 준비가 끝날 때 보고 있던 다른 화면에서 담는 중 화면으로 끌려간다
    if (!open) cancelPick();
  });

  const abortUpload = () => {
    if (uploadAbortRef.current !== null) uploadAbortRef.current.abort();
  };

  const close = () => {
    cancelPick();
    abortUpload();
    setToast(null);
    setOpen(false);
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && !save.isPending) close();
  };

  const showDuplicate = (itemId: number, previewUrl: string) => {
    close();
    onDuplicate({ itemId, previewUrl });
  };

  const discardPicked = () => {
    abortUpload();
    if (picked !== null) URL.revokeObjectURL(picked.previewUrl);
  };

  const handlePick = async (file: File) => {
    pickTurnRef.current += 1;
    const turn = pickTurnRef.current;
    const isStale = () => pickTurnRef.current !== turn;
    setToast(null);
    discardPicked();
    setPicked(null);
    setIsPreparing(true);
    // 시트 안에서 다시 고를 때는 쓰던 메모를 둔다
    if (!open) setMemo('');
    setHasOpened(true);
    setOpen(true);

    let result;
    try {
      result = await prepareImage(file);
    } catch {
      if (isStale()) return;
      setIsPreparing(false);
      setToast(IMAGE_SAVE_FAILED_MESSAGE);
      return;
    }
    if (isStale()) return;
    setIsPreparing(false);
    // 쓰던 메모를 잃지 않게 시트를 둔 채 알리고 다시 고르게 한다
    if (result.kind === 'rejected') {
      setToast(IMAGE_REJECT_MESSAGE[result.reason]);
      return;
    }

    const previewUrl = URL.createObjectURL(result.image);
    const uploadAbort = new AbortController();
    uploadAbortRef.current = uploadAbort;
    const uploading = upload.mutateAsync({
      prepared: result,
      signal: uploadAbort.signal,
    });
    setPicked({ prepared: result, previewUrl, uploading });

    try {
      const uploaded = await uploading;
      if (!isStale() && uploaded.alreadySaved)
        showDuplicate(uploaded.savedItemId, previewUrl);
    } catch (error) {
      setPicked((current) =>
        current !== null && current.uploading === uploading
          ? { ...current, uploading: null }
          : current,
      );
      if (isStale()) return;
      // 동의를 철회한 것만 바로 알린다. 그 밖의 실패는 [담기]가 다시 올린다
      if (toSaveErrorKind(error) !== 'consentRequired') return;
      if (error instanceof Error) refetchMeOnConsentBlock(error);
      onConsentRequired();
    }
  };

  const handlePickMany = async (files: File[]) => {
    pickTurnRef.current += 1;
    const turn = pickTurnRef.current;
    const isStale = () => pickTurnRef.current !== turn;

    let prepared;
    try {
      prepared = await prepareImages(files);
    } catch {
      if (!isStale()) onPickFailed(IMAGE_SAVE_FAILED_MESSAGE);
      return;
    }
    if (isStale()) return;
    const { images, rejectedCount } = prepared;
    const max = readMaxAtOnce();
    // 같은 이미지는 한 장만 담겨 장수에서도 한 번만 센다(PRD IMPORT-09)
    const distinct = uniqueImages(images);
    if (max !== null && distinct.length > max) {
      // 고르는 사이 다른 기기에서 다 썼으면 제외할 것이 없다
      if (max === 0) {
        setIsLimitDialogOpen(true);
        return;
      }
      setOverLimit({
        images: distinct.map((image) => ({
          prepared: image,
          previewUrl: URL.createObjectURL(image.image),
        })),
        picked: images,
        limit: max,
        rejectedCount,
      });
      return;
    }
    if (images.length > 0) onPickMany(images, rejectedCount);
    else onPickFailed(imagesExcludedMessage(rejectedCount));
  };

  const closeOverLimit = () => {
    if (overLimit !== null)
      for (const { previewUrl } of overLimit.images)
        URL.revokeObjectURL(previewUrl);
    setOverLimit(null);
  };

  /** 남긴 이미지와, 그와 같아 보이지 않던 것까지 함께 넘긴다 — 담는 쪽이 중복을 빼고 몇 장인지 알린다 */
  const handleSaveKept = (kept: PreparedImage[]) => {
    if (overLimit === null) return;
    const keptHashes = new Set(kept.map(({ originalHash }) => originalHash));
    const images = overLimit.picked.filter(({ originalHash }) =>
      keptHashes.has(originalHash),
    );
    // 부모가 화면을 옮길 수 있어 제외 화면이 쌓은 방문 기록을 먼저 걷는다
    leaveModalHistory(() => {
      closeOverLimit();
      onPickMany(images, 0);
    });
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files === null ? [] : [...event.target.files];
    // 같은 사진을 다시 골라도 알 수 있게 비운다
    event.target.value = '';
    if (files.length > 1) void handlePickMany(files);
    else if (files.length === 1) void handlePick(files[0]);
  };

  const handleRemove = () => {
    cancelPick();
    discardPicked();
    setPicked(null);
  };

  const handleSave = ({ prepared, uploading, previewUrl }: PickedImage) => {
    // 앞 실패 토스트가 남아 있으면 내린다 — 또 실패하면 새로 뜬다
    setToast(null);
    save.mutate(
      { prepared, uploading, memo },
      {
        onSuccess: (result) => {
          if (result.kind === 'duplicate') {
            showDuplicate(result.itemId, previewUrl);
            return;
          }
          close();
          onSaved();
        },
        onError: (error) => {
          refetchMeOnConsentBlock(error);
          const kind = toSaveErrorKind(error);
          if (kind === 'consentRequired') onConsentRequired();
          else if (kind === 'limitExceeded') setIsLimitDialogOpen(true);
          else setToast(IMAGE_SAVE_FAILED_MESSAGE);
        },
      },
    );
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        onChange={handleFileChange}
        aria-label="담을 이미지"
        hidden
      />
      {hasOpened && (
        <BottomSheet
          open={open}
          onOpenChange={handleOpenChange}
          handle
          aria-label={TITLE}
          closeOnBackdropClick
        >
          {/* 공용 시트 콘텐츠 자리의 위 8 을 걷어 시안 헤더(높이 56)가 손잡이 바로 아래에 붙게 한다 */}
          <div className="-mt-8 flex h-56 items-center justify-between gap-8">
            <h2 className="typo-heading-2-bold text-gray-850">{TITLE}</h2>
            {/* 한도는 시트를 연 뒤에만 묻는다 */}
            {open && <SaveLimitLabel target="image" />}
          </div>
          <div className="flex flex-col gap-8 pb-12">
            {toast !== null && (
              <SheetToast onDone={() => setToast(null)}>
                <Toast status="negative">{toast}</Toast>
              </SheetToast>
            )}
            <div className="flex flex-col gap-40">
              <div className="flex flex-col items-center gap-16">
                <ImagePickerSlot
                  src={picked === null ? null : picked.previewUrl}
                  isPreparing={isPreparing}
                  onPick={() => openPicker({ multiple: false })}
                  onRemove={handleRemove}
                  disabled={save.isPending}
                />
                <TextArea
                  aria-label="메모"
                  placeholder="메모를 쓰면 분류가 더 정확해져요."
                  value={memo}
                  onChange={(event) => setMemo(event.target.value)}
                  readOnly={save.isPending}
                  aria-invalid={isMemoAtLimit(memo)}
                  helper={isMemoAtLimit(memo) ? MEMO_LIMIT_MESSAGE : undefined}
                  showCounter
                  maxLength={MEMO_MAX_LENGTH}
                  className="w-full"
                />
              </div>
              <div className="flex gap-8 *:flex-1">
                <Button
                  variant="secondary"
                  disabled={save.isPending}
                  onClick={close}
                >
                  취소
                </Button>
                <Button
                  disabled={picked === null || save.isPending}
                  onClick={() => {
                    if (picked !== null) handleSave(picked);
                  }}
                >
                  {save.isPending ? (
                    <span className="flex items-center gap-6">
                      <LoadingIndicator size={20} />
                      담는 중
                    </span>
                  ) : (
                    '담기'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </BottomSheet>
      )}
      {overLimit !== null && (
        <ImageExclusionScreen
          open
          images={overLimit.images}
          limit={overLimit.limit}
          rejectedCount={overLimit.rejectedCount}
          onRejectedNoticeDone={clearRejectedNotice}
          onSave={handleSaveKept}
          // 닫으면 화면째 없어져 쌓은 방문 기록이 저절로 걷히지 않는다 — 먼저 걷고 닫는다
          onClose={() => leaveModalHistory(closeOverLimit)}
        />
      )}
      <ImageLimitDialog
        open={isLimitDialogOpen}
        onOpenChange={setIsLimitDialogOpen}
      />
    </>
  );
}
