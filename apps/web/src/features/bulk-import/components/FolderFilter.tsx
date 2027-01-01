'use client';

/** 북마크 폴더 필터 — 여러 개를 고르고 폴더마다 담기는 개수를 보인다 (시안 5378:4932). 길면 줄을 바꾸고, 한 줄보다 긴 이름은 줄인다 */
import { Chip } from '@/components/chip/Chip';
import type { BookmarkFolder } from '@/features/bulk-import/bookmark-export';
import { LinkFilterField } from '@/features/bulk-import/components/LinkFilterField';
import { toggleFolder } from '@/features/bulk-import/utils';

interface FolderFilterProps {
  folders: readonly BookmarkFolder[];
  counts: ReadonlyMap<number | null, number>;
  selected: ReadonlySet<number>;
  onSelectedChange: (selected: ReadonlySet<number>) => void;
}

export function FolderFilter({
  folders,
  counts,
  selected,
  onSelectedChange,
}: FolderFilterProps) {
  return (
    <LinkFilterField label="폴더">
      <ul className="flex flex-wrap gap-8 py-4">
        {folders.map(({ id, name }) => (
          <li key={id} className="max-w-full">
            <Chip
              aria-pressed={selected.has(id)}
              onClick={() =>
                onSelectedChange(toggleFolder(folders, selected, id))
              }
              trailing={
                <span className="typo-label-2-bold">{counts.get(id)}</span>
              }
              className="max-w-full"
            >
              <span className="truncate">{name}</span>
            </Chip>
          </li>
        ))}
      </ul>
    </LinkFilterField>
  );
}
