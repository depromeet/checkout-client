import Link from 'next/link';

import { CaretLeftIcon } from '@/components/icons/CaretLeftIcon';

interface CollectionItemDetailHeaderProps {
  backHref: string;
}

export function CollectionItemDetailHeader({
  backHref,
}: CollectionItemDetailHeaderProps) {
  return (
    <header className="flex h-56 items-center justify-between px-8">
      <Link
        href={backHref}
        aria-label="뒤로 가기"
        className="flex size-dimension-40 items-center justify-center rounded-icon-button-radius text-text-strong focus-visible:outline-2 focus-visible:outline-text-strong"
      >
        <CaretLeftIcon className="size-dimension-24" />
      </Link>
    </header>
  );
}
