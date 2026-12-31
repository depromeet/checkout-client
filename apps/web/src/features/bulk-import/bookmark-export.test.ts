// 잡으려는 실패: 이름만 북마크인 다른 파일을 읽는 것, 하위 폴더의 링크를 상위 폴더나 다음 폴더의 것으로 넣는 것, 이름이 같은 폴더를 하나로 합치는 것,
// 폴더 밖의 링크를 마지막 폴더에 넣는 것, 열 수 없는 주소(`javascript:` · `chrome://`)를 담는 것, 너무 긴 링크를 말없이 빼는 것, 50MB 가 넘는 파일을 읽는 것
// jsdom 의 Blob 에는 text 가 없어 node 의 Response 로 만든다(DOMParser 가 있어야 해 환경은 jsdom)
import { describe, expect, it } from 'vitest';

import { parseBookmarkExport } from '@/features/bulk-import/bookmark-export';
import { EXPORT_MAX_BYTES } from '@/features/bulk-import/utils';

const HEADER = `<!DOCTYPE NETSCAPE-Bookmark-file-1>\r
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">\r
<TITLE>Bookmarks</TITLE>\r
<H1>Bookmarks</H1>\r
`;

const toFile = (content: string | Uint8Array<ArrayBuffer>) =>
  new Response(content).blob();
const parse = async (body: string) =>
  parseBookmarkExport(await toFile(HEADER + body));

// 크롬 · 웨일이 내보낸 실제 파일의 모양
const NESTED = `<DL><p>
    <DT><H3 ADD_DATE="1" LAST_MODIFIED="1" PERSONAL_TOOLBAR_FOLDER="true">북마크바</H3>
    <DL><p>
        <DT><H3 ADD_DATE="1" LAST_MODIFIED="1">개발</H3>
        <DL><p>
            <DT><A HREF="https://a.example.com/?x=1&amp;y=2" ADD_DATE="1" ICON="data:image/png;base64,AA==">A &lt;b&gt;</A>
            <DT><H3 ADD_DATE="1" LAST_MODIFIED="1">읽기</H3>
            <DL><p>
                <DT><A HREF="https://b.example.com/" ADD_DATE="1">B</A>
            </DL><p>
        </DL><p>
        <DT><H3 ADD_DATE="1" LAST_MODIFIED="1">읽기</H3>
        <DL><p>
        </DL><p>
        <DT><A HREF="https://c.example.com/" ADD_DATE="0">C</A>
    </DL><p>
    <DT><A HREF="https://d.example.com/" ADD_DATE="1"></A>
</DL><p>
`;

describe('parseBookmarkExport', () => {
  it('중첩된 폴더와 폴더 밖의 링크를 파일에 나온 순서로 읽는다', async () => {
    expect(await parse(NESTED)).toEqual({
      kind: 'links',
      folders: [
        { id: 0, name: '북마크바', parentId: null },
        { id: 1, name: '개발', parentId: 0 },
        { id: 2, name: '읽기', parentId: 1 },
        { id: 3, name: '읽기', parentId: 0 },
      ],
      links: [
        { url: 'https://a.example.com/?x=1&y=2', title: 'A <b>', folderId: 1 },
        { url: 'https://b.example.com/', title: 'B', folderId: 2 },
        { url: 'https://c.example.com/', title: 'C', folderId: 0 },
        { url: 'https://d.example.com/', title: null, folderId: null },
      ],
      tooLongCount: 0,
    });
  });

  it('http(s) 가 아닌 주소만 있으면 noLinks', async () => {
    const urls = [
      'javascript:alert(1)',
      'chrome://settings',
      'whale://settings',
      'file:///C:/a.html',
      '/relative',
    ];
    const items = urls.map((url) => `<DT><A HREF="${url}">x</A>`).join('\n');

    expect(await parse(`<DL><p>${items}</DL><p>`)).toEqual({ kind: 'noLinks' });
  });

  it('2,048자를 넘는 링크는 빼고 몇 개인지 알려 준다', async () => {
    const longest = 'https://a.com/'.padEnd(2048, 'x');

    expect(
      await parse(
        `<DL><p><DT><A HREF="${longest}">a</A><DT><A HREF="${longest}x">b</A></DL><p>`,
      ),
    ).toMatchObject({ links: [{ url: longest }], tooLongCount: 1 });
  });

  it('첫 줄이 북마크 파일이 아니면 링크가 있어도 unreadable', async () => {
    const html = '<!DOCTYPE html><a href="https://a.example.com/">A</a>';

    expect(await parseBookmarkExport(await toFile(html))).toEqual({
      kind: 'unreadable',
    });
  });

  it('50MB 를 넘으면 tooLarge', async () => {
    const file = await toFile(new Uint8Array(EXPORT_MAX_BYTES + 1));

    expect(await parseBookmarkExport(file)).toEqual({ kind: 'tooLarge' });
  });
});
