import type { Metadata, Viewport } from 'next';
import { Geist_Mono } from 'next/font/google';
import { Suspense } from 'react';

import { GoogleTagManager } from '@next/third-parties/google';
// 시안 글꼴 — 화면에 나온 글자 묶음만 받는다(결정 기록 0007)
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';

import { Providers } from '@/app/providers';
import { CollectionAddMenuRequest } from '@/features/collection/components/CollectionAddMenuRequest';
import { CollectionReturnToast } from '@/features/collection/components/CollectionReturnToast';
import { TermsChangeNotice } from '@/features/consent/components/TermsChangeNotice';
import { TERMS_CHANGE_EFFECTIVE_AT } from '@/features/consent/terms-change';
import { CurrentTabBottomNav } from '@/features/navigation/components/CurrentTabBottomNav';
import { KeyboardViewport } from '@/features/navigation/components/KeyboardViewport';
import { OpenLinkFailedToast } from '@/features/navigation/components/OpenLinkFailedToast';
import { RoutePrefetcher } from '@/features/navigation/components/RoutePrefetcher';
import { SaveGuideSheet } from '@/features/onboarding/components/SaveGuideSheet';
import { getGtmId } from '@/lib/env';
import '@/app/globals.css';

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'CheckOut',
};

// 화면을 기기 끝까지 쓰고, 홈 바 · 노치 자리는 컴포넌트가 `env(safe-area-inset-*)` 로 비운다(하단 탭 · CTA)
export const viewport: Viewport = {
  viewportFit: 'cover',
};

// 화면 폴더는 주소대로 둔다 — 하단 탭이 있는지로 폴더를 나누지 않는다(탭 아래 상세 화면은 하단 탭이 없다).
// 서비스 화면은 모바일 폭 한 칸으로 가운데에 둔다 — 시안이 모바일(393)뿐이라 넓은 화면은 양옆을 회색으로 비운다.
// ⚠️ 임시 — 칸 최대 폭(max-w-md = 448)과 양옆 색(gray-100)은 시안에 없는 값이라 디자인에 물어 바꾼다.
// 하단 탭은 여기 두어 탭을 옮겨도 다시 그려지지 않고, 탭 첫 화면에서만 보인다(`CurrentTabBottomNav`).
// 지금 주소를 읽으므로 Suspense 로 감싼다 — 아래에 동적 주소(/collection/[id] 등)가 생겨도 미리 그리기가 멈추지 않게.
// 휴대폰 키보드가 열리면 하단 탭을 숨기고 채팅을 키보드 위에 붙인다(`KeyboardViewport` · globals.css 의 `data-app-shell`).
// GTM 은 운영 배포에서만 싣는다(`getGtmId`). GA4 는 코드가 아니라 GTM 안에서 연결한다(결정 기록 0014).
export default function RootLayout({ children }: LayoutProps<'/'>) {
  const gtmId = getGtmId();

  return (
    <html lang="ko" className={geistMono.variable}>
      <body className="font-sans antialiased">
        <Providers>
          <div className="min-h-dvh bg-gray-100">
            <div
              data-app-shell
              className="mx-auto flex min-h-dvh max-w-md flex-col bg-white"
            >
              {/* 저장물을 지우거나 없는 저장물에서 돌아가면 상세를 떠난 뒤 앞 화면에서 알린다 — 화면이 바뀌어도 남게 여기서 감싼다 */}
              <CollectionReturnToast>
                {/* 챗봇에서 컬렉션으로 옮기며 담기 메뉴를 펼치는 요청이 화면이 바뀌어도 남게 여기서 감싼다 */}
                <CollectionAddMenuRequest>{children}</CollectionAddMenuRequest>
                <Suspense>
                  <CurrentTabBottomNav />
                </Suspense>
                {/* 하단 탭과 한 Suspense 에 두면 서버가 그린 것과 순서가 어긋날 때가 있어 따로 둔다 */}
                {TERMS_CHANGE_EFFECTIVE_AT !== null && (
                  <Suspense>
                    <TermsChangeNotice
                      effectiveAt={TERMS_CHANGE_EFFECTIVE_AT}
                    />
                  </Suspense>
                )}
                <Suspense>
                  <SaveGuideSheet
                    termsEffectiveAt={TERMS_CHANGE_EFFECTIVE_AT}
                  />
                </Suspense>
                <OpenLinkFailedToast />
              </CollectionReturnToast>
            </div>
          </div>
          <KeyboardViewport />
          {/* 화면에 있는 링크가 여는 화면의 첫 조회를 미리 받는다 — 처음 가는 화면에 로딩 표시가 뜨지 않게(C-68) */}
          <RoutePrefetcher />
        </Providers>
      </body>
      {gtmId !== null && <GoogleTagManager gtmId={gtmId} />}
    </html>
  );
}
