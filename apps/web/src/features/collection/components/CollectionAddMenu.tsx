'use client';

/**
 * 컬렉션의 담기 — 담기 메뉴와 거기서 이어지는 링크로 담기 시트 · 이미지로 담기(#438) · 가져올 곳 시트 (시안 4694:9770 · 4694:9871, #379).
 * 화면을 감싸 두면 안쪽 버튼이 `useCollectionAddMenu` 로 메뉴를 연다 — 첫 화면의 + 버튼(`CollectionAddFab`)과 진열대 빈 칸의 +(`ShelfFiller`, #419).
 * 챗봇 [정보 담기]로 옮겨 온 요청(`CollectionAddMenuRequest`)이 있으면 메뉴를 연 채 보이고, 닫거나 다음으로 넘어가면 요청을 지운다(#457).
 * 한 번에 하나만 열린다. 메뉴에서 시트로 넘어갈 때 메뉴를 먼저 닫고 시트를 열도록 메뉴를 시트보다 앞에 그린다 —
 * 순서가 바뀌면 메뉴가 닫히며 포커스를 연 버튼으로 돌려보내 시트 밖에 포커스가 놓인다.
 * 새로 담으면 토스트로 알린다(시안 4689:24482). 외부 AI 전송 동의를 철회한 동안의 안내 창은 가져오기 탭과 같다(COMMON-03).
 */
import { createContext, type ReactNode, use, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';

import { FloatingToast } from '@/components/toast/FloatingToast';
import { Toast } from '@/components/toast/Toast';
import { ImportSourceSheet } from '@/features/bulk-import/components/ImportSourceSheet';
import { CollectionAddMenuDialog } from '@/features/collection/components/CollectionAddMenuDialog';
import { useCollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { CollectionDuplicateImageSheet } from '@/features/collection/components/CollectionDuplicateImageSheet';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import {
  type DuplicateImage,
  SaveImage,
  type SaveImageHandle,
} from '@/features/import/components/SaveImage';
import { SaveLinkSheet } from '@/features/import/components/SaveLinkSheet';
import { isMobileDevice } from '@/lib/device';
import { itemQueries } from '@/lib/query/item-queries';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

type OpenedPanel = 'menu' | 'link' | 'source';

interface AddToast {
  status: 'positive' | 'negative';
  message: string;
}

interface CollectionAddMenuControl {
  /** 담기 메뉴가 열려 있는지 */
  isOpen: boolean;
  open: () => void;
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
  /** 다음 화면이 아직 없는 담기를 숨길지 */
  hideUnfinished: boolean;
  /** 담기 메뉴를 여는 버튼이 있는 화면 */
  children: ReactNode;
}

export function CollectionAddMenu({
  hideUnfinished,
  children,
}: CollectionAddMenuProps) {
  const addMenuRequest = useCollectionAddMenuRequest();
  const [selected, setSelected] = useState<OpenedPanel | null>(null);
  const saveImageRef = useRef<SaveImageHandle>(null);
  const opened = addMenuRequest.isRequested ? 'menu' : selected;
  const setOpened = (panel: OpenedPanel | null) => {
    addMenuRequest.clear();
    setSelected(panel);
    // 고른 이미지를 준비하는 동안 다른 창을 열면 그 이미지는 버린다 — 나중에 그 위로 겹쳐 뜨지 않게 한다
    if (panel !== null && saveImageRef.current !== null)
      saveImageRef.current.cancelPick();
  };
  const [isConsentDialogOpen, setIsConsentDialogOpen] = useState(false);
  // 링크 시트는 처음 열 때부터 그린다 — 컬렉션에 들어올 때마다 저장 한도를 묻지 않게
  const [hasOpenedLink, setHasOpenedLink] = useState(false);
  // 기기는 누를 때 읽는다 — 그리는 중에는 읽지 않는다(C-18)
  const [isMobile, setIsMobile] = useState(true);
  const [duplicateImage, setDuplicateImage] = useState<DuplicateImage | null>(
    null,
  );
  const [toast, setToast] = useState<AddToast | null>(null);
  const queryClient = useQueryClient();
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setToast(null));

  const handleOpenChange = (open: boolean) => {
    if (!open) setOpened(null);
  };
  const handleSelectLink = () => {
    setHasOpenedLink(true);
    setOpened('link');
  };
  const handleSelectImage = () => {
    setOpened(null);
    // 브라우저는 누른 그 자리에서 열 때만 사진첩을 띄운다 — 다음 그림까지 미루지 않는다
    if (saveImageRef.current !== null) saveImageRef.current.start();
  };
  const handleOpenMenu = () => {
    setOpened('menu');
    // 이미지 한도를 다 썼는지는 사진첩을 열기 전에 알아야 해 메뉴를 열 때 받아 둔다
    void queryClient.prefetchQuery(itemQueries.limits());
  };
  const handleSelectApp = () => {
    setIsMobile(isMobileDevice(window.navigator));
    setOpened('source');
  };

  return (
    <CollectionAddMenuContext
      value={{ isOpen: opened === 'menu', open: handleOpenMenu }}
    >
      {children}
      <CollectionAddMenuDialog
        open={opened === 'menu'}
        onOpenChange={handleOpenChange}
        onSelectLink={handleSelectLink}
        onSelectApp={handleSelectApp}
        onSelectImage={handleSelectImage}
        hideUnfinished={hideUnfinished}
      />
      {hasOpenedLink && (
        <SaveLinkSheet
          open={opened === 'link'}
          onOpenChange={handleOpenChange}
          onSaved={() =>
            setToast({ status: 'positive', message: '링크를 담았어요.' })
          }
          onConsentRequired={() => setIsConsentDialogOpen(true)}
        />
      )}
      <SaveImage
        ref={saveImageRef}
        onSaved={() =>
          setToast({ status: 'positive', message: '이미지를 담았어요.' })
        }
        onPickFailed={(message) => setToast({ status: 'negative', message })}
        onDuplicate={setDuplicateImage}
        onConsentRequired={() => setIsConsentDialogOpen(true)}
      />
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
      />
      {toast !== null && (
        <FloatingToast onDone={() => setToast(null)}>
          <Toast status={toast.status}>{toast.message}</Toast>
        </FloatingToast>
      )}
    </CollectionAddMenuContext>
  );
}
