'use client';

/**
 * 컬렉션 첫 화면의 담기 — 오른쪽 아래 + 버튼과 거기서 이어지는 담기 메뉴 · 링크로 담기 시트 · 가져올 곳 시트 (시안 4694:9770 · 4694:9871, #379).
 * 한 번에 하나만 열린다. 메뉴에서 시트로 넘어갈 때 메뉴를 먼저 닫고 시트를 열도록 메뉴를 시트보다 앞에 그린다 —
 * 순서가 바뀌면 메뉴가 닫히며 포커스를 + 버튼으로 돌려보내 시트 밖에 포커스가 놓인다.
 * 새로 담으면 토스트로 알린다(시안 4689:24482). 외부 AI 전송 동의를 철회한 동안의 안내 창은 가져오기 탭과 같다(COMMON-03).
 */
import { useState } from 'react';

import { ABOVE_BOTTOM_NAV } from '@/components/bottom-navigation/utils';
import { Fab } from '@/components/fab/Fab';
import { Toast } from '@/components/toast/Toast';
import { ImportSourceSheet } from '@/features/bulk-import/components/ImportSourceSheet';
import { CollectionAddMenuDialog } from '@/features/collection/components/CollectionAddMenuDialog';
import { CollectionFloatingToast } from '@/features/collection/components/CollectionFloatingToast';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import { SaveLinkSheet } from '@/features/import/components/SaveLinkSheet';
import { cn } from '@/lib/cn';
import { isMobileDevice } from '@/lib/device';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

type OpenedPanel = 'menu' | 'link' | 'source';

/** 동의 철회 동안 띄우는 창 — 담으려 하면 안내 창, [다시 동의하기]를 누르면 다시 동의 확인 창 */
type ConsentDialog = 'required' | 'reagree';

interface CollectionAddMenuProps {
  /** 다음 화면이 아직 없는 담기를 숨길지 */
  hideUnfinished: boolean;
}

export function CollectionAddMenu({ hideUnfinished }: CollectionAddMenuProps) {
  const [opened, setOpened] = useState<OpenedPanel | null>(null);
  const [consentDialog, setConsentDialog] = useState<ConsentDialog | null>(
    null,
  );
  // 링크 시트는 처음 열 때부터 그린다 — 컬렉션에 들어올 때마다 저장 한도를 묻지 않게
  const [hasOpenedLink, setHasOpenedLink] = useState(false);
  // 기기는 누를 때 읽는다 — 그리는 중에는 읽지 않는다(C-18)
  const [isMobile, setIsMobile] = useState(true);
  const [isSavedToastOpen, setIsSavedToastOpen] = useState(false);
  // 다른 화면에 갔다 돌아오면 떠 있던 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setIsSavedToastOpen(false));

  const handleOpenChange = (open: boolean) => {
    if (!open) setOpened(null);
  };
  const handleConsentDialogChange = (open: boolean) => {
    if (!open) setConsentDialog(null);
  };
  const handleSelectLink = () => {
    setHasOpenedLink(true);
    setOpened('link');
  };
  const handleSelectApp = () => {
    setIsMobile(isMobileDevice(window.navigator));
    setOpened('source');
  };

  return (
    <>
      {/* 하단 탭 위 20 — 시안 값(`ABOVE_BOTTOM_NAV`).
          앱 화면 칸 오른쪽 끝에 맞추려고 칸 폭의 자리를 깔고, 자리는 누르기를 뒤로 흘린다. 키보드가 열리면 하단 탭처럼 숨긴다 */}
      <div
        className={cn(
          'pointer-events-none fixed inset-x-0 z-10 mx-auto flex max-w-md justify-end px-20 in-data-keyboard-open:hidden',
          ABOVE_BOTTOM_NAV.fabBottom,
        )}
      >
        <Fab
          variant="primary"
          aria-label="담기 메뉴 열기"
          aria-haspopup="dialog"
          aria-expanded={opened === 'menu'}
          onClick={() => setOpened('menu')}
          // 토스트가 이 버튼을 덮지 않고 위에 뜬다(하단 기준선, 시안 Toast 공통 규칙)
          data-bottom-bar
          className="pointer-events-auto"
        />
      </div>
      <CollectionAddMenuDialog
        open={opened === 'menu'}
        onOpenChange={handleOpenChange}
        onSelectLink={handleSelectLink}
        onSelectApp={handleSelectApp}
        hideUnfinished={hideUnfinished}
      />
      {hasOpenedLink && (
        <SaveLinkSheet
          open={opened === 'link'}
          onOpenChange={handleOpenChange}
          onSaved={() => setIsSavedToastOpen(true)}
          onConsentRequired={() => setConsentDialog('required')}
        />
      )}
      <ImportSourceSheet
        open={opened === 'source'}
        onOpenChange={handleOpenChange}
        isMobile={isMobile}
      />
      <ConsentRequiredDialog
        open={consentDialog === 'required'}
        onOpenChange={handleConsentDialogChange}
        onReagree={() => setConsentDialog('reagree')}
      />
      <AiReagreeDialog
        open={consentDialog === 'reagree'}
        onOpenChange={handleConsentDialogChange}
      />
      {isSavedToastOpen && (
        <CollectionFloatingToast onDone={() => setIsSavedToastOpen(false)}>
          <Toast status="positive">링크를 담았어요.</Toast>
        </CollectionFloatingToast>
      )}
    </>
  );
}
