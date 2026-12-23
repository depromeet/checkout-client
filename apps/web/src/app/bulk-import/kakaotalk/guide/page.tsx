import { KakaoTalkGuide } from '@/features/bulk-import/components/KakaoTalkGuide';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 카카오톡 내보내기 가이드(#378) — 시안 머리에는 뒤로 가기만 있어 화면 이름은 화면 낭독기에만 준다
export default function KakaoTalkGuidePage() {
  return (
    <>
      <BackPageHeader backHref={ROUTES.collection}>
        <span className="sr-only">카카오톡에서 가져오기</span>
      </BackPageHeader>
      <KakaoTalkGuide />
    </>
  );
}
