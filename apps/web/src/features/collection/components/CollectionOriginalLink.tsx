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
    // ⚠️ 임시 문구: 상세의 안전하지 않은 원문 주소 안내는 시안 · PRD 에 없다.
    // PRD 4-1 저장 시트 입력 오류(· 논의) 문구를 빌려 쓴다 — 기획 답이 오면 바꾼다
    return (
      <div>
        <p className="pb-8 text-center typo-label-2-regular text-gray-700">
          링크 주소가 맞는지 확인해 주세요.
        </p>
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
