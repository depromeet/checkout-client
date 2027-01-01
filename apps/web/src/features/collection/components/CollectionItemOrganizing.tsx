import Link from 'next/link';

import { ClockIcon } from '@/components/icons/ClockIcon';
import { ROUTES } from '@/lib/routes';

/**
 * 정리 중인 저장물에 주소로 들어왔을 때 상세 대신 보인다 (INSIGHT-05, 시안 5804:27805).
 * 머무는 동안에도 상세 조회가 5초마다 다시 받아, 정리가 끝나면 상세로 바뀐다.
 */
export function CollectionItemOrganizing() {
  return (
    // 시안에는 위 막대가 없다 — 상세 화면이 먼저 그린 뒤로 가기를 덮는다
    <div
      role="status"
      className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white px-20 pt-48 pb-80 text-center"
    >
      {/* 시안은 그림 자리(80)만 있고 그림이 정해지지 않았다 */}
      <span className="flex size-80 items-center justify-center rounded-full bg-gray-50 text-gray-700">
        <ClockIcon className="size-dimension-28" />
      </span>
      <p className="pt-20 typo-headline-2-bold text-gray-900">
        정보를 정리하고 있어요.
      </p>
      <p className="pt-4 typo-label-1-reading-regular text-gray-500">
        잠시 후 다시 찾아와 주세요.
      </p>
      <Link
        href={ROUTES.collection}
        replace
        className="mt-20 flex h-dimension-48 items-center rounded-12 bg-gray-900 px-16 typo-body-2-normal-bold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-900 active:bg-gray-800"
      >
        컬렉션으로 이동
      </Link>
    </div>
  );
}
