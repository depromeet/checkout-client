'use client';

import Link from 'next/link';

import { MagnifyingGlassIcon } from '@/components/icons/MagnifyingGlassIcon';
import { AppBottomNav } from '@/features/navigation/components/AppBottomNav';
import { ROUTES } from '@/lib/routes';

interface NotFoundScreenProps {
  /** 로그인됨 표시가 있으면 켜진 탭 없는 하단 탭을 함께 둔다 — 로그인 안 한 사람에게는 두지 않는다 */
  showTabs: boolean;
}

/**
 * 없는 주소 · 없는 화면(`notFound()`) — Next 기본 영어 404 대신 보인다(#232).
 * 시안이 없어 임시 디자인이다(12/10 결정 — 시안이 오면 맞춘다). 모양은 목록 빈 상태(`CollectionListEmpty`)를 따른다 —
 * 회색 동그라미 안 아이콘 · 굵은 제목 · 회색 설명 · 글자 링크. 새 그림은 만들지 않고 기존 아이콘을 쓴다.
 * [홈으로 가기]는 첫 화면(`/`)으로 간다 — 로그인한 사람은 채팅이나 컬렉션, 안 한 사람은 proxy 가 로그인 화면으로 보낸다.
 * 클라이언트 컴포넌트다 — 하단 탭(`AppBottomNav`)이 아이콘 컴포넌트를 넘겨, 서버 컴포넌트(`not-found.tsx`)에서 바로 그리면 오류가 난다
 */
export function NotFoundScreen({ showTabs }: NotFoundScreenProps) {
  return (
    <>
      {/* <main> 은 두지 않는다 — notFound() 로 뜰 때는 컬렉션 · 가져오기 레이아웃의 <main> 안에 그려져 두 겹이 된다 */}
      <div className="flex flex-1 flex-col items-center justify-center px-32 py-48 text-center">
        <span className="flex size-dimension-64 items-center justify-center rounded-full bg-gray-50 text-gray-700">
          <MagnifyingGlassIcon className="size-dimension-28" />
        </span>
        <h1 className="pt-20 typo-headline-2-bold text-gray-900">
          페이지를 찾을 수 없어요.
        </h1>
        <p className="max-w-full pt-4 typo-label-1-reading-regular text-balance break-keep text-gray-500">
          주소가 바뀌었거나 사라진 페이지예요.
        </p>
        <Link
          className="mt-8 rounded-8 px-12 py-8 typo-label-1-normal-bold text-gray-900 focus-visible:outline-2 focus-visible:outline-gray-900"
          href={ROUTES.home}
        >
          홈으로 가기
        </Link>
      </div>
      {showTabs && <AppBottomNav activeTab={null} />}
    </>
  );
}
