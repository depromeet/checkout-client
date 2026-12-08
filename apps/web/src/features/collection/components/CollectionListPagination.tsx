'use client';

import { useEffect, useRef } from 'react';

interface CollectionListPaginationProps {
  onLoad: () => void;
}

/** 요청이 진행 중이거나 실패한 동안은 목록 화면이 관찰 지점을 내린다. */
export function CollectionListPagination({
  onLoad,
}: CollectionListPaginationProps) {
  const sentinel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = sentinel.current;
    if (element === null || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        onLoad();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [onLoad]);

  return (
    <div ref={sentinel} className="flex justify-center py-8">
      <button
        type="button"
        className="sr-only rounded-8 p-8 typo-label-1-normal-bold focus:not-sr-only focus-visible:outline-2"
        onClick={onLoad}
      >
        더 불러오기
      </button>
    </div>
  );
}
