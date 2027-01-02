import {
  type BookmarkFolder,
  type BookmarkLink,
  parseBookmarkExport,
} from '@/features/bulk-import/bookmark-export';
import {
  type KakaoLink,
  parseKakaoExport,
} from '@/features/bulk-import/kakao-export';
import {
  type NotionLink,
  parseNotionExport,
} from '@/features/bulk-import/notion-export';
import { openSharedFile } from '@/features/bulk-import/shared-file';

/** 가져온 곳 — 서버 I-7 의 `source` 와 같은 값 */
export type ExportSource = 'KAKAO_TALK' | 'NOTION' | 'BROWSER_BOOKMARK';

/** 링크를 찾을 파일 — 사용자가 고른 파일도, 앱이 공유받은 파일도 이 모양으로 시작한다 */
export interface ExportFile {
  /** 고를 때마다 다른 값 — 같은 파일을 다시 골라도 새로 읽는다 */
  id: number;
  source: ExportSource;
  /** `'shared'` 는 앱이 공유받아 들고 있는 파일 — 읽을 때 앱에서 연다(결정 기록 0038) */
  file: File | 'shared';
}

interface FoundLinksBase {
  kind: 'links';
  /** 2,048자를 넘어 뺀 개수 */
  tooLongCount: number;
}

interface FoundKakaoLinks extends FoundLinksBase {
  source: 'KAKAO_TALK';
  links: KakaoLink[];
}

interface FoundNotionLinks extends FoundLinksBase {
  source: 'NOTION';
  links: NotionLink[];
}

interface FoundBookmarkLinks extends FoundLinksBase {
  source: 'BROWSER_BOOKMARK';
  links: BookmarkLink[];
  folders: BookmarkFolder[];
}

/** 파일에서 찾은 링크와, 가져온 곳의 필터에 쓰는 값 */
export type FoundExportLinks =
  FoundKakaoLinks | FoundNotionLinks | FoundBookmarkLinks;

export type ExportFileFailure = 'unreadable' | 'tooLarge' | 'noLinks';

export type ExportFileResult = FoundExportLinks | { kind: ExportFileFailure };

/** 가져온 곳에 맞게 파일을 읽는다. 파일은 기기 안에서만 읽는다 (PRD IMPORT-08) */
export async function readExportFile({
  source,
  file: picked,
}: ExportFile): Promise<ExportFileResult> {
  const file = picked === 'shared' ? await openSharedFile() : picked;
  // 앱에 파일이 없거나 앱이 답하지 않았다
  if (file === null) return { kind: 'unreadable' };
  if (source === 'KAKAO_TALK') {
    const result = await parseKakaoExport(file);
    return result.kind === 'links' ? { ...result, source } : result;
  }
  if (source === 'BROWSER_BOOKMARK') {
    const result = await parseBookmarkExport(file);
    return result.kind === 'links' ? { ...result, source } : result;
  }
  const result = await parseNotionExport(file);
  // 표(`.csv`)만 든 파일은 표에서 링크를 찾지 않아, 링크가 없는 파일과 같게 알린다
  if (result.kind === 'tablesOnly') return { kind: 'noLinks' };
  return result.kind === 'links' ? { ...result, source } : result;
}
