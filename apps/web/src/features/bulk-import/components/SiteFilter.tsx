'use client';

/** 사이트 필터 — 여러 개를 고르고 사이트마다 개수를 보인다 (시안 4865:30229). 링크가 없는 사이트도 0개로 보인다 */
import { SelectListItem } from '@/components/select-list-item/SelectListItem';
import { IMPORT_SITES, type ImportSite } from '@/features/bulk-import/utils';

interface SiteFilterProps {
  counts: Record<ImportSite, number>;
  selected: ReadonlySet<ImportSite>;
  onToggle: (site: ImportSite) => void;
}

export function SiteFilter({ counts, selected, onToggle }: SiteFilterProps) {
  return (
    <ul className="flex flex-col gap-4 py-4">
      {IMPORT_SITES.map(({ site, label }) => (
        <li key={site}>
          <SelectListItem
            aria-pressed={selected.has(site)}
            description={`${counts[site]}개`}
            onClick={() => onToggle(site)}
          >
            {label}
          </SelectListItem>
        </li>
      ))}
    </ul>
  );
}
