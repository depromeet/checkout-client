'use client';

/**
 * 브라우저 북마크 내보내기 가이드 — 위에서 크롬 · 네이버 웨일을 고른다(시안 `크롬 / 네이버 웨일 / 노션` 5356:6170).
 * 바꾸면 첫 단계부터 본다.
 */
import { useState } from 'react';

import { SegmentedControl } from '@/components/segmented-control/SegmentedControl';
import { SegmentedControlItem } from '@/components/segmented-control/SegmentedControlItem';
import { GuideSteps } from '@/features/bulk-import/components/GuideSteps';
import {
  BOOKMARK_GUIDES,
  type BookmarkGuideBrowser,
} from '@/features/bulk-import/guides';

export function BookmarkGuide() {
  const [picked, setPicked] = useState<BookmarkGuideBrowser>('chrome');

  return (
    <div className="flex flex-1 flex-col pt-20">
      <SegmentedControl
        aria-label="브라우저"
        value={picked}
        onValueChange={(value) =>
          setPicked(value === 'whale' ? 'whale' : 'chrome')
        }
        className="mx-20 mb-40"
      >
        <SegmentedControlItem value="chrome">크롬</SegmentedControlItem>
        <SegmentedControlItem value="whale">네이버웨일</SegmentedControlItem>
      </SegmentedControl>
      <GuideSteps
        key={picked}
        guide={BOOKMARK_GUIDES[picked]}
        source="BROWSER_BOOKMARK"
      />
    </div>
  );
}
