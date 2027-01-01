'use client';

import { useSearchParams } from 'next/navigation';

import { CollectionAttentionScreen } from '@/features/collection/components/CollectionAttentionScreen';
import { attentionBatchIdOf } from '@/features/collection/utils';

/** 주소의 담기 번호를 읽어 "확인이 필요한 정보"를 그린다 — 번호가 바뀌면 지켜보던 다시 정리도 새로 시작한다 */
export function CollectionAttentionPageContent() {
  const batchId = attentionBatchIdOf(useSearchParams());
  return <CollectionAttentionScreen key={batchId} batchId={batchId} />;
}
