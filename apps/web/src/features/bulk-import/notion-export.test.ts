// @vitest-environment node
// 잡으려는 실패: 제목에 대괄호가 있거나 콜아웃 · 들여 쓴 블록에 든 링크를 놓치는 것, 노션 안의 페이지 링크를 담는 것, 제목 자리의 주소를 제목으로 쓰는 것,
// 붙은 글을 주소로 넣는 것, `javascript:` 주소를 담는 것, 표만 든 파일을 링크가 없는 파일로 알리는 것, 너무 긴 링크를 말없이 빼는 것, 50MB 를 글이 아니라 zip 전체로 재는 것,
// `http` 없이 적은 주소에 한글까지 붙여 담는 것, zip 안에 zip 으로 나온 내보내기를 읽지 못하는 것, 페이지에 첨부한 zip 의 글까지 읽는 것
// jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { strToU8, type Zippable, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { parseNotionExport } from '@/features/bulk-import/notion-export';
import { EXPORT_MAX_BYTES } from '@/features/bulk-import/utils';

const parseZip = (files: Zippable) =>
  parseNotionExport(new Blob([zipSync(files)]));
const parse = (markdown: string) => parseZip({ '글.md': strToU8(markdown) });

const A = 'https://a.example.com/1';

describe('parseNotionExport', () => {
  it.each([
    ['제목이 있는 링크', `[📢 제목!](${A})`, '📢 제목!'],
    ['제목에 대괄호', `[[플리] 겨울 | 노래](${A})`, '[플리] 겨울 | 노래'],
    ['꾸민 제목', `[**굵은** 제목](${A})`, '굵은 제목'],
    ['제목 자리에 주소', `[${A}](${A})`, null],
    ['주소만 적힌 줄', A, null],
    ['주소에 붙은 글', `이거 ${A}입니다!`, null],
    ['목록', `- 하나\n    - [둘](${A})`, '둘'],
    ['콜아웃', `<aside>\n💡 [안내](${A})\n</aside>`, '안내'],
    [
      'HTML',
      `<details>\n${A}\n<img src="https://a.com/i.png">\n</details>`,
      null,
    ],
    ['문단 아래 들여 쓴 블록', `문단\n\n    [안쪽](${A})`, '안쪽'],
  ])('링크를 뽑는다 — %s', async (_, markdown, title) => {
    expect(await parse(markdown)).toEqual({
      kind: 'links',
      links: [{ url: A, title }],
      tooLongCount: 0,
    });
  });

  it('노션 안의 페이지 · 딸린 파일 · 코드의 주소와 http(s) 가 아닌 주소는 빼고, 노션 공개 페이지는 남긴다', async () => {
    expect(
      await parse(
        [
          '[페이지](https://app.notion.com/p/abc)',
          '[실행](javascript:alert(1))',
          '[하위 페이지](%EA%B8%80%20abc.md)',
          '```\nhttps://code.example.com\n```',
          '[공개](https://team.notion.site/abc)',
        ].join('\n\n'),
      ),
    ).toMatchObject({ links: [{ url: 'https://team.notion.site/abc' }] });
  });

  it('`http(s)://` 없이 적은 주소는 빼고, 같은 줄의 링크는 남긴다', async () => {
    expect(await parse(`www.example.com입니다 ${A}`)).toMatchObject({
      links: [{ url: A }],
    });
  });

  it('글이 여럿이면 zip 에 든 순서대로, 글에 나온 순서대로 준다', async () => {
    expect(
      await parseZip({
        '나.md': strToU8('https://a.com/1\n\n[둘](https://a.com/2)'),
        '표.csv': strToU8('https://a.com/csv'),
        '나/가.md': strToU8('https://a.com/3'),
      }),
    ).toMatchObject({
      links: [
        { url: 'https://a.com/1' },
        { url: 'https://a.com/2' },
        { url: 'https://a.com/3' },
      ],
    });
  });

  it('2,048자를 넘는 링크는 빼고 몇 개인지 알려 준다', async () => {
    const tooLong = 'https://a.com/'.padEnd(2049, 'x');

    expect(await parse(`[긴 것](${tooLong})\n\n${tooLong}`)).toEqual({
      kind: 'links',
      links: [],
      tooLongCount: 2,
    });
  });

  it('링크가 없는 글은 noLinks, 표만 있으면 tablesOnly', async () => {
    expect(await parse('# 제목\n\n글')).toEqual({ kind: 'noLinks' });
    expect(
      await parseZip({
        '표.csv': strToU8(A),
        '__MACOSX/._글.md': strToU8('부가 정보'),
      }),
    ).toEqual({ kind: 'tablesOnly' });
  });

  it('글도 표도 없는 zip 과 zip 이 아닌 파일은 unreadable', async () => {
    expect(await parseZip({ 'a.jpg': new Uint8Array(3) })).toEqual({
      kind: 'unreadable',
    });
    expect(await parseNotionExport(new Blob([A]))).toEqual({
      kind: 'unreadable',
    });
  });

  it('글을 푼 크기로 50MB 를 잰다', async () => {
    const big = new Uint8Array(EXPORT_MAX_BYTES + 1);

    expect(await parseZip({ '글.md': big })).toEqual({ kind: 'tooLarge' });
    expect(
      await parseZip({ '글.md': strToU8(A), '영상.mp4': big }),
    ).toMatchObject({ kind: 'links' });
  });

  // 안쪽 zip 은 압축하지 않고 담길 수도, 한 번 더 압축될 수도 있다
  it.each([0, 6] as const)(
    'zip 안에 나뉘어 든 zip 의 글을 모두 읽는다 — 압축 %i',
    async (level) => {
      const part = (url: string) =>
        [zipSync({ '글.md': strToU8(url) }), { level }] as const;
      expect(
        await parseZip({
          'ExportBlock-1-Part-1.zip': [...part('https://a.com/1')],
          'ExportBlock-1-Part-2.zip': [...part('https://a.com/2')],
        }),
      ).toMatchObject({
        links: [{ url: 'https://a.com/1' }, { url: 'https://a.com/2' }],
      });
    },
  );

  it('글과 함께 든 zip 은 첨부 파일이라 열지 않는다', async () => {
    expect(
      await parseZip({
        '글.md': strToU8(A),
        '글/첨부.zip': zipSync({ 'README.md': strToU8('https://a.com/2') }),
      }),
    ).toMatchObject({ links: [{ url: A }] });
  });

  it('안쪽 zip 에 표만 있으면 tablesOnly, 깨졌으면 unreadable', async () => {
    expect(
      await parseZip({ 'Part-1.zip': zipSync({ '표.csv': strToU8(A) }) }),
    ).toEqual({ kind: 'tablesOnly' });
    expect(await parseZip({ 'Part-1.zip': strToU8('깨짐') })).toEqual({
      kind: 'unreadable',
    });
  });

  it('나뉜 zip 의 글을 모두 더해 50MB 를 잰다', async () => {
    const half = zipSync({ '글.md': new Uint8Array(EXPORT_MAX_BYTES / 2 + 1) });

    expect(await parseZip({ 'Part-1.zip': half, 'Part-2.zip': half })).toEqual({
      kind: 'tooLarge',
    });
  });
});
