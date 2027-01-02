'use client';

/**
 * 컬렉션의 담기 — 담기 메뉴와 거기서 이어지는 링크로 담기 시트 · 이미지로 담기(#438) · 가져올 곳 시트 (시안 4694:9770 · 4694:9871, #379).
 * 화면을 감싸 두면 안쪽 버튼이 `useCollectionAddMenu` 로 메뉴를 연다 — 첫 화면의 + 버튼(`CollectionAddFab`).
 * 한 번에 담는 중 화면도 감싸, [다른 이미지 고르기] · [다른 파일 고르기]가 메뉴 없이 사진첩 · 가져올 곳을 연다(#439).
 * 챗봇 [정보 담기]로 옮겨 온 요청(`CollectionAddMenuRequest`)이 있으면 메뉴를 연 채 보이고, 닫거나 다음으로 넘어가면 요청을 지운다(#457).
 * 한 번에 하나만 열린다. 메뉴에서 시트로 넘어갈 때 메뉴를 먼저 닫고 시트를 열도록 메뉴를 시트보다 앞에 그린다 —
 * 순서가 바뀌면 메뉴가 닫히며 포커스를 연 버튼으로 돌려보내 시트 밖에 포커스가 놓인다.
 * 이미지를 한 번에 담을 수 있는 장수보다 많이 고르면 뺄 것부터 고른 뒤 담는다(#539).
 * 새로 담으면 토스트로 알린다(시안 4689:24482). 외부 AI 전송 동의를 철회한 동안은 안내 창을 띄운다(COMMON-03).
 */
import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, use, useRef, useState } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { ImportSourceSheet } from '@/features/bulk-import/components/ImportSourceSheet';
import { CollectionAddMenuDialog } from '@/features/collection/components/CollectionAddMenuDialog';
import { useCollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { CollectionDuplicateImageSheet } from '@/features/collection/components/CollectionDuplicateImageSheet';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import type { ImportBatch } from '@/features/import/api/import-batch.schema';
import { ImagesOverLimit } from '@/features/import/components/ImagesOverLimit';
import {
  type DuplicateImage,
  SaveImage,
  type SaveImageHandle,
} from '@/features/import/components/SaveImage';
import { SaveLimitDialog } from '@/features/import/components/SaveLimitDialog';
import { SaveLinkSheet } from '@/features/import/components/SaveLinkSheet';
import { SavingInProgressDialog } from '@/features/import/components/SavingInProgressDialog';
import {
  type PickedFile,
  readMaxImagesAtOnce,
  savingBatchType,
  useSaveImages,
} from '@/features/import/import-queries';
import {
  type PickedImage,
  useOverLimitImages,
} from '@/features/import/useOverLimitImages';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { isMobileDevice } from '@/lib/device';
import { itemQueries } from '@/lib/query/item-queries';
import { isLimitUsedUp } from '@/lib/query/utils';
import { ROUTES } from '@/lib/routes';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

type OpenedPanel = 'menu' | 'link' | 'source';

interface CollectionAddMenuControl {
  /** 담기 메뉴가 열려 있는지 */
  isOpen: boolean;
  open: () => void;
  /** 메뉴 없이 [이미지로 담기]를 바로 시작한다 — 누른 자리에서 불러야 사진첩이 열린다 */
  pickImage: () => void;
  /** 메뉴 없이 [앱에서 가져오기]를 바로 시작한다 */
  pickSource: () => void;
}

const CollectionAddMenuContext = createContext<CollectionAddMenuControl | null>(
  null,
);

/** 담기 메뉴를 연다. `CollectionAddMenu` 밖에서 부르면 열 메뉴가 없어 던진다 */
export function useCollectionAddMenu() {
  const menu = use(CollectionAddMenuContext);
  if (menu === null)
    throw new Error('useCollectionAddMenu 는 CollectionAddMenu 안에서만 쓴다');
  return menu;
}

interface CollectionAddMenuProps {
  /** [앱에서 가져오기]를 숨길지 */
  hideApp: boolean;
  /** [이미지로 담기]를 숨길지 */
  hideImage: boolean;
  /** 담기 메뉴를 여는 버튼이 있는 화면 */
  children: ReactNode;
}

export function CollectionAddMenu({
  hideApp,
  hideImage,
  children,
}: CollectionAddMenuProps) {
  const queryClient = useQueryClient();
  const addMenuRequest = useCollectionAddMenuRequest();
  const [selected, setSelected] = useState<OpenedPanel | null>(null);
  const saveImageRef = useRef<SaveImageHandle>(null);
  const opened = addMenuRequest.isRequested ? 'menu' : selected;
  const setOpened = (panel: OpenedPanel | null) => {
    addMenuRequest.clear();
    setSelected(panel);
  };
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false);
  // [앱에서 가져오기]에서 막혔으면 다시 동의한 뒤 가져올 곳 시트로 이어 간다
  const [resumesApp, setResumesApp] = useState(false);
  const [isLimitDialogOpen, setIsLimitDialogOpen] = useState(false);
  const [isSavingDialogOpen, setIsSavingDialogOpen] = useState(false);
  // 닫히는 동안에도 문구가 남게 창의 열림과 따로 둔다
  const [savingType, setSavingType] = useState<ImportBatch['type']>('LINK');
  // 링크 시트는 처음 열 때부터 그린다 — 컬렉션에 들어올 때마다 저장 한도를 묻지 않게
  const [hasOpenedLink, setHasOpenedLink] = useState(false);
  // 기기는 누를 때 읽는다 — 그리는 중에는 읽지 않는다(C-18)
  const [isMobile, setIsMobile] = useState(true);
  const [duplicateImage, setDuplicateImage] = useState<DuplicateImage | null>(
    null,
  );
  const [toast, setToast] = useState<string | null>(null);
  // 한도를 다 썼는지는 사진첩 · 시트를 열기 전에 알아야 해 메뉴가 열리면 받아 둔다. 그리지 않는 보조 조회라
  // 받기 전 · 실패 때는 고르게 두고 서버가 막는다(C-17)
  useQuery({ ...itemQueries.limits(), enabled: opened === 'menu' });
  const router = useRouter();
  const saveImages = useSaveImages();
  const overLimitImages = useOverLimitImages();
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setToast(null));

  const handleOpenChange = (open: boolean) => {
    if (!open) setOpened(null);
  };
  const openConsentDialog = (resumes: boolean) => {
    setResumesApp(resumes);
    setIsConsentDialogOpen(true);
  };
  // 누를 때 캐시만 본다 — 받기 전이면 열어 두고 서버의 429 로 안내한다. 창 문구가 "이번 주"라 일주일 한도를 받았을 때만 막는다
  const blockOnLinkLimit = () => {
    const limits = queryClient.getQueryData(itemQueries.limits().queryKey);
    const byType = limits === undefined ? null : limits.saveByType;
    if (byType === null || !isLimitUsedUp(byType.link)) return false;
    setOpened(null);
    setIsLimitDialogOpen(true);
    return true;
  };
  const handleSelectLink = () => {
    if (blockOnLinkLimit()) return;
    setHasOpenedLink(true);
    setOpened('link');
  };
  const handleSelectImage = () => {
    setOpened(null);
    // 브라우저는 누른 그 자리에서 열 때만 사진첩을 띄운다 — 다음 그림까지 미루지 않는다
    if (saveImageRef.current !== null) saveImageRef.current.start();
  };
  // 진행 · 결과는 담는 중 화면이 뮤테이션 캐시에서 읽는다
  const startSavingImages = (files: readonly PickedFile[]) => {
    saveImages.mutate({ files });
    // 담는 중 화면에서 다시 고른 것이면 이미 그 화면이다
    if (window.location.pathname !== ROUTES.collectionSaving)
      router.push(ROUTES.collectionSaving);
  };
  const handlePickMany = (files: File[]) => {
    // 담지 않을 이미지까지 준비하지 않게 뺄 것부터 고른다. 한도를 받지 못했으면 그대로 담고 서버가 막는다
    const limit = readMaxImagesAtOnce(queryClient);
    if (limit !== null && files.length > limit)
      overLimitImages.start(files, limit);
    else startSavingImages(files);
  };
  const handleSaveKept = (kept: PickedImage[]) => {
    overLimitImages.clear();
    startSavingImages(kept);
  };
  const openSourceSheet = () => {
    // 앞서 담은 것의 정리까지 끝나야 또 한 번에 담을 수 있다 — 파일을 고르기 전에 알린다
    const saving = savingBatchType(queryClient);
    if (saving !== null) {
      setOpened(null);
      setSavingType(saving);
      setIsSavingDialogOpen(true);
      return;
    }
    if (blockOnLinkLimit()) return;
    setIsMobile(isMobileDevice(window.navigator));
    setOpened('source');
  };
  // 동의를 철회했으면 파일을 고르기 전에 먼저 묻는다(COMMON-03)
  const handleSelectApp = () => {
    const me = queryClient.getQueryData(memberQueries.me().queryKey);
    if (me !== undefined && isAiConsentWithdrawn(me)) {
      setOpened(null);
      openConsentDialog(true);
      return;
    }
    openSourceSheet();
  };

  return (
    <CollectionAddMenuContext
      value={{
        isOpen: opened === 'menu',
        open: () => setOpened('menu'),
        pickImage: handleSelectImage,
        pickSource: handleSelectApp,
      }}
    >
      {children}
      <CollectionAddMenuDialog
        open={opened === 'menu'}
        onOpenChange={handleOpenChange}
        onSelectLink={handleSelectLink}
        onSelectApp={handleSelectApp}
        onSelectImage={handleSelectImage}
        hideApp={hideApp}
        hideImage={hideImage}
      />
      {hasOpenedLink && (
        <SaveLinkSheet
          open={opened === 'link'}
          onOpenChange={handleOpenChange}
          onSaved={() => setToast('링크를 담았어요.')}
          onConsentRequired={() => openConsentDialog(false)}
        />
      )}
      <SaveImage
        ref={saveImageRef}
        onSaved={() => setToast('이미지를 담았어요.')}
        onPickMany={handlePickMany}
        onDuplicate={setDuplicateImage}
        onConsentRequired={() => openConsentDialog(false)}
      />
      {overLimitImages.picked !== null && (
        <ImagesOverLimit
          images={overLimitImages.picked.images}
          limit={overLimitImages.picked.limit}
          onPreviewError={overLimitImages.convertPreview}
          onSave={handleSaveKept}
          onClose={overLimitImages.cancel}
        />
      )}
      {/* 담기 시트가 닫히며 넘어오므로 그 뒤에 그린다 */}
      {duplicateImage !== null && (
        <CollectionDuplicateImageSheet
          image={duplicateImage}
          onClose={() => setDuplicateImage(null)}
        />
      )}
      <ImportSourceSheet
        open={opened === 'source'}
        onOpenChange={handleOpenChange}
        isMobile={isMobile}
      />
      <ConsentRequiredDialog
        open={isConsentDialogOpen}
        onOpenChange={setIsConsentDialogOpen}
        onAgreed={resumesApp ? openSourceSheet : undefined}
      />
      <SaveLimitDialog
        open={isLimitDialogOpen}
        onOpenChange={setIsLimitDialogOpen}
        target="link"
      />
      <SavingInProgressDialog
        open={isSavingDialogOpen}
        onOpenChange={setIsSavingDialogOpen}
        type={savingType}
      />
      {toast !== null && (
        <FloatingToast onDone={() => setToast(null)}>
          <Toast status="positive">{toast}</Toast>
        </FloatingToast>
      )}
    </CollectionAddMenuContext>
  );
}
