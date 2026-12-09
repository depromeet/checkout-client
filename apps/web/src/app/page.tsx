import { redirect } from 'next/navigation';

import { ROUTES } from '@/lib/routes';

// 첫 화면은 챗봇이다 (PRD COMMON-06)
export default function Home() {
  redirect(ROUTES.chat);
}
