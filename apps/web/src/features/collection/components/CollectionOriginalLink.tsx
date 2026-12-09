import { InlineAlert } from '@/components/inline-alert/InlineAlert';
import { ORIGINAL_UNAVAILABLE_NOTICE } from '@/features/collection/utils';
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
    // 안전하지 않은 원문 주소는 시안 Inline Alert Cause=Restricted 로 알린다(디자인 답변 12/9).
    // ⚠️ 임시: 이 경우의 화면 시안이 없어 문구는 Restricted 화면(2947:23205) 그대로, 자리는 누를 수 없는 [원문 보기] 바로 위다
    return (
      <div>
        <InlineAlert title={ORIGINAL_UNAVAILABLE_NOTICE.title} className="mb-8">
          {ORIGINAL_UNAVAILABLE_NOTICE.description}
        </InlineAlert>
        <span
          role="link"
          aria-disabled="true"
          className="flex h-dimension-56 items-center justify-center rounded-12 bg-surface-disable-primary typo-body-1-normal-bold text-foreground-disable-primary"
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
      className="flex h-dimension-56 items-center justify-center rounded-12 bg-primary-500 typo-body-1-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-primary-600"
    >
      원문 보기
    </a>
  );
}
