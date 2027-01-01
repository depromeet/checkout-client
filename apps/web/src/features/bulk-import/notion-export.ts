import { strFromU8 } from 'fflate';
import { lexer, type Token, walkTokens } from 'marked';

import {
  EXPORT_MAX_BYTES,
  extractUrls,
  type FoundLinks,
  toFoundLinks,
  toLinkTitle,
} from '@/features/bulk-import/utils';
import { readZipFiles, readZipNames } from '@/features/bulk-import/zip';
import { toSafeExternalUrl } from '@/lib/safe-url';

/** 노션 글에서 찾은 링크. 글 내용은 담지 않는다 */
export interface NotionLink {
  url: string;
  title: string | null;
}

/**
 * `tablesOnly` 는 글(`.md`) 없이 표(`.csv`)만 든 것 — 표에서는 아직 링크를 찾지 않는다.
 * `unreadable` 은 노션 내보내기 zip 이 아닌 것, `tooLarge` 는 글을 푼 크기가 50MB 를 넘는 것
 */
export type NotionExportResult =
  | FoundLinks<NotionLink>
  | { kind: 'tablesOnly' }
  | { kind: 'unreadable' }
  | { kind: 'tooLarge' };

// 콜아웃은 `<aside>` 로 감싸 나온다. 그대로 두면 마크다운이 안의 글을 HTML 로 보고 링크를 읽지 않는다
const CALLOUT_TAG = /^[ \t]*<\/?aside>[ \t]*$/gm;

/** 노션 안의 다른 페이지를 가리키는 링크 */
function isNotionPageLink(url: string) {
  const { hostname, pathname } = new URL(url);
  return hostname === 'app.notion.com' && pathname.startsWith('/p/');
}

/** 굵게 · 기울임 같은 꾸밈을 뗀 글 */
function plainText(tokens: readonly Token[]): string {
  return tokens
    .map((token) => {
      if ('tokens' in token && token.tokens !== undefined)
        return plainText(token.tokens);
      return 'text' in token ? token.text : token.raw;
    })
    .join('');
}

function readLinks(markdown: string): NotionLink[] {
  const links: NotionLink[] = [];
  walkTokens(lexer(markdown), (token) => {
    // 문단 아래에 들여 쓴 블록은 네 칸 들여 나와 마크다운에서는 코드가 된다. ``` 로 감싼 진짜 코드는 읽지 않는다
    if (token.type === 'code' && token.codeBlockStyle === 'indented') {
      links.push(...readLinks(token.text));
      return;
    }
    // HTML 로 적힌 글 안의 링크. 마크다운으로 나누지 못해 주소만 뽑고, 그림 주소는 링크가 아니라 뺀다
    if (token.type === 'html') {
      const html = token.raw.replace(/<img\b[^>]*>/gi, '');
      links.push(...extractUrls(html).map((url) => ({ url, title: null })));
      return;
    }
    if (token.type !== 'link') return;
    // `[제목](주소)` · `<주소>` 가 아니면 글에 그냥 적힌 주소다 — 뒤에 붙은 한글 · 문장부호를 떼고, `http(s)://` 없이 적은 `www.` 주소는 카톡처럼 뺀다
    if (!/^[[<]/.test(token.raw)) {
      links.push(
        ...extractUrls(token.raw).map((url) => ({ url, title: null })),
      );
      return;
    }
    links.push({
      url: token.href,
      title: toLinkTitle(
        plainText(token.tokens === undefined ? [] : token.tokens),
      ),
    });
  });
  return links.filter(
    ({ url }) => toSafeExternalUrl(url) !== null && !isNotionPageLink(url),
  );
}

/**
 * 노션 내보내기 zip 의 글(`.md`)에서 링크와 제목을 뽑는다 (IMPORT-08).
 * 링크는 zip 에 든 글의 순서, 글에 나온 순서이고, 같은 링크도 합치지 않는다(`uniqueByUrl`)
 */
export async function parseNotionExport(
  file: Blob,
): Promise<NotionExportResult> {
  try {
    const names = (await readZipNames(file)).map((name) => name.toLowerCase());
    if (!names.some((name) => name.endsWith('.md'))) {
      return names.some((name) => name.endsWith('.csv'))
        ? { kind: 'tablesOnly' }
        : { kind: 'unreadable' };
    }
    const result = await readZipFiles(file, {
      isWanted: (name) => name.toLowerCase().endsWith('.md'),
      maxBytes: EXPORT_MAX_BYTES,
    });
    if (result.kind === 'tooLarge') return result;
    return toFoundLinks(
      result.files.flatMap((bytes) =>
        readLinks(strFromU8(bytes).replace(CALLOUT_TAG, '\n')),
      ),
    );
  } catch {
    // 깨졌거나 zip 이 아닌 파일, 읽는 중에 사라진 파일
    return { kind: 'unreadable' };
  }
}
