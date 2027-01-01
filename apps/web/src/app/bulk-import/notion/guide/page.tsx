import { GuideSteps } from '@/features/bulk-import/components/GuideSteps';
import { NOTION_GUIDE } from '@/features/bulk-import/guides';
import { BackPageHeader } from '@/features/navigation/components/BackPageHeader';
import { ROUTES } from '@/lib/routes';

// 노션 내보내기 가이드(#378) — 시안 머리에는 뒤로 가기만 있어 화면 이름은 화면 낭독기에만 준다
export default function NotionGuidePage() {
  return (
    <>
      <BackPageHeader backHref={ROUTES.collection}>
        <span className="sr-only">노션에서 가져오기</span>
      </BackPageHeader>
      <div className="flex flex-1 flex-col pt-24">
        <GuideSteps guide={NOTION_GUIDE} source="NOTION" />
      </div>
    </>
  );
}
