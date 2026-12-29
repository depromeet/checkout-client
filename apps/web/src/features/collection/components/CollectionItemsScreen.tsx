'use client';

/**
 * 새 목록 화면 (INSIGHT-04). 고른 카테고리 · 탭 · "미확인만 보기"를 주소에서 읽고 쓴다.
 * 고를 때는 Next 라우터 대신 `history.replaceState` 로 주소만 바꾼다 — 라우터가 `useSearchParams` 를 맞춰 주고, 서버에 화면을 다시 묻지 않는다.
 * 기록을 쌓지 않아 뒤로 가기 한 번이면 목록에 들어오기 전 화면이다.
 * ⚠️ 아직 화면에 붙이지 않았다. 서버 값이 올라오면 `CollectionListScreen` 을 대신한다(#449)
 */
import { useSearchParams } from 'next/navigation';

import { CollectionItemsView } from '@/features/collection/components/CollectionItemsView';
import {
  type ListKind,
  type ListView,
  listViewHref,
  toListView,
} from '@/features/collection/utils';

interface CollectionItemsScreenProps {
  kind: ListKind;
}

export function CollectionItemsScreen({ kind }: CollectionItemsScreenProps) {
  const view = toListView(useSearchParams());

  const handleViewChange = (next: ListView) =>
    window.history.replaceState(null, '', listViewHref(kind, next));

  return (
    <CollectionItemsView
      kind={kind}
      view={view}
      onViewChange={handleViewChange}
    />
  );
}
