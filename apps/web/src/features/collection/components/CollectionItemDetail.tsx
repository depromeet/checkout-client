'use client';

import { useEffect, useState } from 'react';

import { useMutationState, useSuspenseQuery } from '@tanstack/react-query';

import {
  bookmarkMutationKey,
  collectionQueries,
  deleteMutationKey,
  itemMutationKeys,
  useOpenCollectionOriginal,
  useRecordItemView,
} from '@/features/collection/collection-queries';
import { CollectionBookmarkButton } from '@/features/collection/components/CollectionBookmarkButton';
import { CollectionBookmarkToast } from '@/features/collection/components/CollectionBookmarkToast';
import { CollectionDetailToast } from '@/features/collection/components/CollectionDetailToast';
import { CollectionItemDeleteMenu } from '@/features/collection/components/CollectionItemDeleteMenu';
import { CollectionItemDetailContent } from '@/features/collection/components/CollectionItemDetailContent';
import { CollectionItemDetailMedia } from '@/features/collection/components/CollectionItemDetailMedia';
import { CollectionItemEmbed } from '@/features/collection/components/CollectionItemEmbed';
import { CollectionMissingItem } from '@/features/collection/components/CollectionMissingItem';
import {
  type CollectionItemNavigation,
  embedTarget,
  detailLeaveReason,
  type DetailToast,
} from '@/features/collection/utils';
import { AiReagreeDialog } from '@/features/consent/components/AiReagreeDialog';
import { ConsentRequiredDialog } from '@/features/consent/components/ConsentRequiredDialog';
import { memberQueries } from '@/features/member/member-queries';
import { isAiConsentWithdrawn } from '@/features/member/utils';
import { useCloseOnHide } from '@/lib/useCloseOnHide';

interface CollectionItemDetailProps {
  itemId: number;
  navigation: CollectionItemNavigation;
}

type ConsentDialog = 'required' | 'reagree';

/** 띄운 토스트 — 같은 알림이 이어져도 새로 띄우도록 차례를 쥔다 */
interface ShownDetailToast extends DetailToast {
  turn: number;
}

/** 이 저장물의 마지막 요청 실패 — 404 면 없는 저장물로 정리한다 */
function useLastMutationError(mutationKey: readonly unknown[]) {
  return useMutationState({
    filters: { mutationKey, exact: true },
    select: ({ state }) => state.error,
  }).at(-1);
}

export function CollectionItemDetail({
  itemId,
  navigation: { backHref, entryPath },
}: CollectionItemDetailProps) {
  const detail = useSuspenseQuery(collectionQueries.detail(itemId));
  const { mutate: recordView } = useRecordItemView(itemId);
  const original = useOpenCollectionOriginal(itemId);
  // 인스타그램 · X 게시물은 이미지 자리에 임베드한다. 불러오지 못하면 기본 이미지 자리와 안내 상자의 실패 줄 (IMPORT-05)
  const embed = embedTarget(detail.data.originalUrl);
  const [embedFailed, setEmbedFailed] = useState(false);
  const showsEmbed = embed !== null && !embedFailed;
  // 내 정보는 화면 입구(MemberGate)가 받아 두어 기다리지 않는다
  const { data: me } = useSuspenseQuery(memberQueries.me());
  const consentWithdrawn = isAiConsentWithdrawn(me);
  const [consentDialog, setConsentDialog] = useState<ConsentDialog | null>(
    null,
  );
  const [toast, setToast] = useState<ShownDetailToast | null>(null);
  // 다른 화면에 갔다 돌아오면 떠 있던 메모 · 카테고리 토스트는 닫혀 있다(#170)
  useCloseOnHide(() => setToast(null));
  const mutationErrors = [
    useLastMutationError(bookmarkMutationKey(itemId)),
    useLastMutationError(deleteMutationKey(itemId)),
    useLastMutationError(itemMutationKeys.updateMemo(itemId)),
    useLastMutationError(itemMutationKeys.chooseCategory(itemId)),
  ];
  // 동의를 철회해 정리가 멈춘 저장물은 주소로 바로 들어와도 없는 저장물처럼 돌아간다 (COMMON-03, 사용자 결정).
  // 돌아간 화면의 "정보를 찾을 수 없어요." 는 없는 저장물(404)일 때만 띄운다 (#273)
  const leaveReason = detailLeaveReason(
    [detail.error, original.error, ...mutationErrors],
    detail.data,
    consentWithdrawn,
  );
  const isMissing = leaveReason !== null;

  const handleNotify = (next: DetailToast) => {
    setToast((current) => ({
      ...next,
      turn: current === null ? 1 : current.turn + 1,
    }));
  };

  const handleConsentDialogChange = (open: boolean) => {
    if (!open) setConsentDialog(null);
  };

  useEffect(() => {
    if (isMissing) return;

    // ⚠️ C-18 예외: S-11 조회 기록은 "표시될 때 한 번"이라 옮길 핸들러가 없어 타이머로 보낸다.
    // Strict Mode 의 첫 효과는 보내기 전에 정리된다
    const task = window.setTimeout(() => recordView(entryPath), 0);
    return () => window.clearTimeout(task);
  }, [entryPath, isMissing, recordView]);

  return leaveReason !== null ? (
    <CollectionMissingItem
      itemId={itemId}
      backHref={backHref}
      reason={leaveReason}
    />
  ) : (
    <>
      <div className="absolute top-8 right-8 flex">
        <CollectionBookmarkButton
          itemId={itemId}
          bookmarked={detail.data.bookmarked}
          placement="header"
        />
        <CollectionItemDeleteMenu itemId={itemId} backHref={backHref} />
      </div>
      <CollectionItemDetailContent
        item={detail.data}
        media={
          showsEmbed ? (
            <CollectionItemEmbed
              kind={embed.kind}
              source={embed.source}
              onFail={() => setEmbedFailed(true)}
            />
          ) : (
            <CollectionItemDetailMedia
              thumbnailUrl={detail.data.thumbnailUrl}
            />
          )
        }
        embedFailed={embedFailed}
        openingOriginal={original.isPending}
        onOpenOriginal={() => original.mutate()}
        consentWithdrawn={consentWithdrawn}
        onConsentRequired={() => setConsentDialog('required')}
        onNotify={handleNotify}
      />
      <CollectionBookmarkToast itemId={itemId} />
      {toast !== null && (
        <CollectionDetailToast
          key={toast.turn}
          toast={toast}
          onDone={() => setToast(null)}
        />
      )}
      <ConsentRequiredDialog
        open={consentDialog === 'required'}
        onOpenChange={handleConsentDialogChange}
        onReagree={() => setConsentDialog('reagree')}
      />
      <AiReagreeDialog
        open={consentDialog === 'reagree'}
        onOpenChange={handleConsentDialogChange}
      />
    </>
  );
}
