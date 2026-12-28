import { ArrowSquareOutIcon } from '@/components/icons/ArrowSquareOutIcon';
import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import { ORIGINAL_UNAVAILABLE_NOTICE } from '@/features/collection/utils';
import { toSafeExternalUrl } from '@/lib/safe-url';

interface CollectionOriginalLinkProps {
  url: string;
  /** 이미지 저장물은 [크게 보기]로 담은 이미지를 연다 */
  isImage: boolean;
  onOpen: () => void;
}

export function CollectionOriginalLink({
  url,
  isImage,
  onOpen,
}: CollectionOriginalLinkProps) {
  const href = toSafeExternalUrl(url);
  const label = isImage ? '크게 보기' : '보러가기';

  // 새 탭 여는 기본 동작 뒤에 기록을 시작한다.
  const handleOpen = () => {
    window.setTimeout(onOpen, 0);
  };

  if (href === null) {
    // 안전하지 않은 원문 주소는 시안 Inline Alert Cause=Restricted 로 알린다(디자인 답변 12/9).
    // ⚠️ 임시: 이 경우의 화면 시안이 없어 문구는 Restricted 화면(2947:23205) 그대로, 자리는 누를 수 없는 [보러가기] 바로 위다
    return (
      <div>
        <InlineAlert title={ORIGINAL_UNAVAILABLE_NOTICE.title} className="mb-8">
          {ORIGINAL_UNAVAILABLE_NOTICE.description}
        </InlineAlert>
        <span
          role="link"
          aria-disabled="true"
          className="flex h-dimension-56 items-center justify-center rounded-16 bg-surface-disable-primary typo-body-1-normal-bold text-foreground-disable-primary"
        >
          {label}
        </span>
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={handleOpen}
      onAuxClick={(event) => {
        if (event.button === 1) handleOpen();
      }}
      // ⚠️ C-56 예외: 그라데이션은 공용 `Button` Primary Large 와 같다 — 새 탭으로 여는 링크라 버튼을 쓰지 못한다
      className="flex h-dimension-56 items-center justify-center gap-6 rounded-16 bg-primary-500 bg-[radial-gradient(60%_160%_at_0%_100%,rgb(255_138_102/0.8)_0%,rgb(255_106_69/0.8)_35%,rgb(255_69_36/0)_90%)] typo-body-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600"
    >
      {label}
      {!isImage && <ArrowSquareOutIcon className="size-dimension-24" />}
    </a>
  );
}
