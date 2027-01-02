import { QueryErrorBoundary } from '@/components/query-boundary/QueryErrorBoundary';
import { ExportFileProvider } from '@/features/bulk-import/components/ExportFileProvider';
import { MemberGate } from '@/features/member/components/MemberGate';

// 다른 앱에서 한 번에 가져오기와 그 아래 화면은 로그인 · 가입 동의를 마친 회원만 본다(COMMON-03). 틀(main)은 경계 밖
export default function BulkImportLayout({
  children,
}: LayoutProps<'/bulk-import'>) {
  return (
    <main className="flex flex-1 flex-col">
      <QueryErrorBoundary>
        <MemberGate>
          <ExportFileProvider>{children}</ExportFileProvider>
        </MemberGate>
      </QueryErrorBoundary>
    </main>
  );
}
