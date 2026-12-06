import type { Metadata } from 'next';
import { Geist_Mono } from 'next/font/google';
// 시안 글꼴 — 화면에 나온 글자 묶음만 받는다(결정 기록 0007)
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';

import { Providers } from '@/app/providers';
import '@/app/globals.css';

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'CheckOut',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="ko" className={geistMono.variable}>
      <body className="font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
