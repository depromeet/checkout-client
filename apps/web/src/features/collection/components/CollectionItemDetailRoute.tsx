'use client';

/**
 * 저장물 상세 주소(`[itemId]` · `from` · `message`)를 브라우저에서 읽는다.
 * 서버에서 읽으면 페이지가 요청마다 그려져, 목록에서 누를 때마다 서버를 다녀온 뒤에야 상세 조회가 시작됐다(#180).
 * 화면 쪽 훅은 즉시 이동 때 라우터가 가진 주소로 바로 값을 준다 — 페이지가 정적 껍데기에 들어가 서버를 다녀오지 않는다
 * (설치된 Next 문서 `instant-navigation.md` 'Client Component Pages', `optimizing-the-static-shell.md`).
 */
import { notFound, useParams, useSearchParams } from 'next/navigation';

import { CollectionItemDetailScreen } from '@/features/collection/components/CollectionItemDetailScreen';
import {
  collectionItemNavigation,
  parseItemId,
} from '@/features/collection/utils';
import { CHAT_MESSAGE_PARAM } from '@/lib/routes';

interface DetailParams extends Record<string, string> {
  itemId: string;
}

export function CollectionItemDetailRoute() {
  const { itemId: segment } = useParams<DetailParams>();
  const searchParams = useSearchParams();
  const itemId = parseItemId(segment);
  if (itemId === null) notFound();

  return (
    <CollectionItemDetailScreen
      key={itemId}
      itemId={itemId}
      navigation={collectionItemNavigation(
        searchParams.get('from') ?? undefined,
        searchParams.get(CHAT_MESSAGE_PARAM),
      )}
    />
  );
}
