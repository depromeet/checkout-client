import {
  EXPORT_MAX_BYTES,
  type FoundLinks,
  toFoundLinks,
  toLinkTitle,
} from '@/features/bulk-import/utils';
import { toSafeExternalUrl } from '@/lib/safe-url';

export interface BookmarkFolder {
  /** 파일에 나온 순서 — 이름은 겹칠 수 있어 번호로 가른다 */
  id: number;
  name: string;
  /** 맨 위 폴더면 null */
  parentId: number | null;
}

export interface BookmarkLink {
  url: string;
  title: string | null;
  /** 바로 위 폴더. 폴더에 들지 않은 링크면 null */
  folderId: number | null;
}

type BookmarkLinks = Extract<FoundLinks<BookmarkLink>, { kind: 'links' }>;

/** `unreadable` 은 북마크 내보내기 파일이 아닌 것, `tooLarge` 는 50MB 를 넘는 것 */
export type BookmarkExportResult =
  | (BookmarkLinks & { folders: BookmarkFolder[] })
  | { kind: 'noLinks' }
  | { kind: 'unreadable' }
  | { kind: 'tooLarge' };

const BOOKMARK_HEADER = /^\s*<!DOCTYPE NETSCAPE-Bookmark-file-1>/i;

/**
 * 폴더는 이름(`<h3>`) 뒤에 목록(`<dl>`)이 오고, 그 목록 안에 링크와 하위 폴더가 든다.
 * 닫지 않은 `<DT>` · `<p>` 가 많아 부모 · 자식 대신 문서에 나온 순서와 가장 가까운 목록으로 읽는다
 */
function readBookmarks(html: string) {
  // 문서로만 읽는다 — 스크립트를 실행하거나 아이콘을 불러오지 않는다
  const document = new DOMParser().parseFromString(html, 'text/html');
  const folders: BookmarkFolder[] = [];
  const links: BookmarkLink[] = [];
  const folderByList = new Map<Element, number | null>();
  // 이름은 나왔고 목록은 아직 나오지 않은 폴더
  let opening: number | null = null;

  const folderAround = (element: Element | null) => {
    const list = element === null ? null : element.closest('dl');
    const folderId = list === null ? null : folderByList.get(list);
    return folderId === undefined ? null : folderId;
  };

  for (const element of document.querySelectorAll('h3, dl, a[href]')) {
    if (element.matches('h3')) {
      opening = folders.length;
      folders.push({
        id: opening,
        name: element.textContent.trim(),
        parentId: folderAround(element),
      });
    } else if (element.matches('dl')) {
      folderByList.set(
        element,
        opening === null ? folderAround(element.parentElement) : opening,
      );
      opening = null;
    } else {
      const href = element.getAttribute('href');
      const url = href === null ? '' : href.trim();
      // `javascript:` · `chrome://` · `whale://` · `file://` 을 뺀다
      if (toSafeExternalUrl(url) === null) continue;
      links.push({
        url,
        title: toLinkTitle(element.textContent),
        folderId: folderAround(element),
      });
    }
  }
  return { folders, links };
}

/**
 * 크롬 · 웨일 북마크 내보내기 파일(`.html`)에서 링크 · 제목 · 폴더를 뽑는다 (IMPORT-08).
 * 링크는 파일에 나온 순서이고, 같은 링크도 합치지 않는다 — 합치는 것은 폴더로 거른 뒤다(`filterByFolders` → `uniqueByUrl`)
 */
export async function parseBookmarkExport(
  file: Blob,
): Promise<BookmarkExportResult> {
  if (file.size > EXPORT_MAX_BYTES) return { kind: 'tooLarge' };
  // 읽는 중에 사라진 파일은 던진다
  const html = await file.text().catch(() => '');
  if (!BOOKMARK_HEADER.test(html)) return { kind: 'unreadable' };

  const { folders, links } = readBookmarks(html);
  const found = toFoundLinks(links);
  return found.kind === 'links' ? { ...found, folders } : found;
}
