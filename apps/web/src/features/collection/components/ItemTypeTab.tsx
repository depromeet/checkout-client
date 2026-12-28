import { Tab } from '@/components/tab/Tab';
import { TabItem } from '@/components/tab/TabItem';
import { formatCount } from '@/features/collection/utils';
import type { ListCounts } from '@/lib/api/get-items.schema';

/** 목록을 나누는 저장물 종류 — S-2 `itemType` 으로 보내는 값 */
export type ItemTypeFilter = 'LINK' | 'IMAGE';

interface ItemTypeTabProps {
  value: ItemTypeFilter;
  onValueChange: (value: ItemTypeFilter) => void;
  /** 불러오는 동안과 실패했을 때는 null — 이름만 보인다 */
  counts: Pick<ListCounts, 'link' | 'image'> | null;
}

/** 전체 · 카테고리 목록의 링크 · 이미지 탭 (INSIGHT-04, 시안 5804:27940) */
export function ItemTypeTab({
  value,
  onValueChange,
  counts,
}: ItemTypeTabProps) {
  return (
    <Tab
      aria-label="저장물 종류"
      value={value}
      onValueChange={(next) =>
        onValueChange(next === 'IMAGE' ? 'IMAGE' : 'LINK')
      }
      className="px-8"
    >
      <TabItem value="LINK">
        {counts === null ? '링크' : `링크 ${formatCount(counts.link)}`}
      </TabItem>
      <TabItem value="IMAGE">
        {counts === null ? '이미지' : `이미지 ${formatCount(counts.image)}`}
      </TabItem>
    </Tab>
  );
}
