/**
 * "확인이 필요한 정보" 화면 (PRD 4-1, 시안 5804:26956).
 * ⚠️ 아직 경로에 붙이지 않았다. 서버 값이 올라오면 `/collection/attention` 에 붙인다(#455)
 */
import { LoadingStatus } from '@/components/loading-indicator/LoadingStatus';
import { CollectionAttention } from '@/features/collection/components/CollectionAttention';
import { CollectionItemDetailHeader } from '@/features/collection/components/CollectionItemDetailHeader';
import { CollectionQueryBoundary } from '@/features/collection/components/CollectionQueryBoundary';
import { ROUTES } from '@/lib/routes';

export function CollectionAttentionScreen() {
  return (
    <>
      <CollectionItemDetailHeader backHref={ROUTES.collection} />
      <CollectionQueryBoundary
        errorLayout="centered"
        fallback={<LoadingStatus />}
      >
        <CollectionAttention />
      </CollectionQueryBoundary>
    </>
  );
}
