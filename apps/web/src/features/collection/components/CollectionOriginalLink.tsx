import { toSafeExternalUrl } from '@/lib/safe-url';

interface CollectionOriginalLinkProps {
  url: string;
  onOpen: () => void;
}

export function CollectionOriginalLink({
  url,
  onOpen,
}: CollectionOriginalLinkProps) {
  const href = toSafeExternalUrl(url);

  // 새 탭 여는 기본 동작 뒤에 기록을 시작한다.
  const handleOpen = () => {
    window.setTimeout(onOpen, 0);
  };

  if (href === null) {
    return (
      <div>
        <p className="pb-8 text-center typo-label-2-regular text-text-neutral">
          링크 주소가 맞는지 확인해 주세요.
        </p>
        <span
          role="link"
          aria-disabled="true"
          className="flex h-dimension-button-height-large items-center justify-center rounded-button-radius bg-disabled-bg typo-body-1-normal-bold text-disabled-fg"
        >
          원문 보기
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
      className="flex h-dimension-button-height-large items-center justify-center rounded-button-radius bg-primary typo-body-1-normal-bold text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text-strong active:bg-primary-pressed"
    >
      원문 보기
    </a>
  );
}
