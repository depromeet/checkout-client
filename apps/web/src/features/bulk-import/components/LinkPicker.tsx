'use client';

/**
 * 링크 고르기 — 시안 `IMPORT-08 · 링크 고르기`(카카오톡 4865:30229 · 노션 4953:28262 · 북마크 5378:4932).
 * 제목의 개수는 파일에서 새로 담을 수 있는 전체라 필터를 바꿔도 그대로고, 중복 · 사이트 · 담기 개수는 필터를 건 뒤로 다시 센다.
 * 이번 주 남은 개수를 넘으면 담지 못하게 하고, 자동으로 줄이지 않는다.
 * 남은 개수를 받기 전에는 넘는지 알 수 없어 담기 버튼을 끈다.
 */
import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@/components/button/Button';
import { Cta } from '@/components/cta/Cta';
import { FolderFilter } from '@/features/bulk-import/components/FolderFilter';
import { KakaoLinkFilters } from '@/features/bulk-import/components/KakaoLinkFilters';
import { LinkFilterField } from '@/features/bulk-import/components/LinkFilterField';
import { NoMatchingLinks } from '@/features/bulk-import/components/NoMatchingLinks';
import { SiteFilter } from '@/features/bulk-import/components/SiteFilter';
import type { FoundExportLinks } from '@/features/bulk-import/export-file';
import {
  canFilterBySender,
  type CheckedUrls,
  excludedLinksMessage,
  IMPORT_SITES,
  type ImportSite,
  overLimitCount,
  type PeriodFilter,
  pickableLinks,
  type SenderFilter,
  countSavableByFolder,
  pickLinks,
} from '@/features/bulk-import/utils';
import { cn } from '@/lib/cn';
import { itemQueries } from '@/lib/query/item-queries';
import { remainingCount } from '@/lib/query/utils';

interface LinkPickerProps {
  found: FoundExportLinks;
  checkedUrls: CheckedUrls;
  /** 로그인한 이름 — '내가 보낸 링크'를 가른다 */
  myName: string;
  /** [N개 담기] — 화면에 보일 순서대로 준다 */
  onSave: (urls: string[]) => void;
}

export function LinkPicker({
  found,
  checkedUrls,
  myName,
  onSave,
}: LinkPickerProps) {
  const hasSender =
    found.source === 'KAKAO_TALK' && canFilterBySender(found.links, myName);
  // 처음 고른 값은 시안 기본 화면과 같다
  const [sender, setSender] = useState<SenderFilter>(
    hasSender ? 'mine' : 'all',
  );
  const [period, setPeriod] = useState<PeriodFilter>('1month');
  const [folderIds, setFolderIds] = useState<ReadonlySet<number>>(
    () =>
      new Set(
        found.source === 'BROWSER_BOOKMARK'
          ? found.folders.map(({ id }) => id)
          : [],
      ),
  );
  const [sites, setSites] = useState<ReadonlySet<ImportSite>>(
    () => new Set(IMPORT_SITES.map(({ site }) => site)),
  );
  // 기간은 고르기 시작한 때부터 센다 — 고르는 동안 개수가 저절로 바뀌지 않는다
  const [now] = useState(() => new Date());
  // 받지 못하면 남은 개수를 보이지 않고 담게 둔다. 넘으면 서버가 막는다(C-17 예외)
  const limits = useQuery(itemQueries.limits());

  const totalCount = pickableLinks<{ url: string }>(found.links, checkedUrls)
    .links.length;
  const picked = pickLinks(found, checkedUrls, {
    sender,
    myName,
    period,
    now,
    folderIds,
    sites,
  });
  const excludedMessage = excludedLinksMessage(
    picked.duplicateCount,
    found.tooLongCount,
  );
  const remaining =
    limits.data === undefined ? null : remainingCount(limits.data.save);
  const overCount =
    remaining === null ? 0 : overLimitCount(picked.urls.length, remaining);

  const handleSiteToggle = (site: ImportSite) => {
    const next = new Set(sites);
    if (!next.delete(site)) next.add(site);
    setSites(next);
  };

  return (
    <>
      <div className="flex flex-1 flex-col gap-40 px-20 py-24">
        <div className="flex flex-col gap-12">
          <h2 className="typo-heading-1-bold text-gray-850">
            링크 <span className="text-primary-500">{totalCount}개</span> 중
            <br />
            담아둘 링크를 골라 주세요
          </h2>
          {excludedMessage !== null && (
            <p className="typo-body-1-normal-medium whitespace-pre-line text-gray-400">
              {excludedMessage}
            </p>
          )}
        </div>
        {/* 묶음 사이는 카카오톡 24, 북마크 40 이다(시안) */}
        <div
          className={cn(
            'flex flex-col',
            found.source === 'BROWSER_BOOKMARK' ? 'gap-40' : 'gap-24',
          )}
        >
          {found.source === 'KAKAO_TALK' && (
            <KakaoLinkFilters
              hasSender={hasSender}
              sender={sender}
              onSenderChange={setSender}
              period={period}
              onPeriodChange={setPeriod}
            />
          )}
          {found.source === 'BROWSER_BOOKMARK' && found.folders.length > 0 && (
            <FolderFilter
              folders={found.folders}
              counts={countSavableByFolder(found, checkedUrls)}
              selected={folderIds}
              onSelectedChange={setFolderIds}
            />
          )}
          <LinkFilterField label="사이트">
            {found.source === 'KAKAO_TALK' && !picked.hasMatch ? (
              <NoMatchingLinks />
            ) : (
              <SiteFilter
                counts={picked.siteCounts}
                selected={sites}
                onToggle={handleSiteToggle}
              />
            )}
          </LinkFilterField>
        </div>
      </div>
      <Cta
        variant="vertical"
        background="gradient"
        safeArea
        className="sticky bottom-0"
      >
        {remaining !== null && (
          <p
            aria-live="polite"
            className="py-4 text-center typo-label-1-normal-medium text-gray-400"
          >
            {remaining}개까지 담을 수 있어요
            {overCount > 0 && (
              <>
                {' · '}
                <span className="text-foreground-negative-primary">
                  {overCount}개 초과
                </span>
              </>
            )}
          </p>
        )}
        <Button
          disabled={
            picked.urls.length === 0 || overCount > 0 || limits.isPending
          }
          onClick={() => onSave(picked.urls)}
        >
          {picked.urls.length}개 담기
        </Button>
      </Cta>
    </>
  );
}
