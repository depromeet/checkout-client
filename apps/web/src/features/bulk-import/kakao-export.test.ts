// @vitest-environment node
// 잡으려는 실패: 기기마다 다른 내보내기 형식을 못 읽거나 다른 형식으로 읽는 것, 오전 · 오후 12시를 반대로 바꾸거나 24시간 표기를 못 읽는 것,
// 둘째 줄에 있는 링크를 놓치거나 다른 메시지의 시각 · 보낸 사람을 붙이는 것, Windows 에서 날짜 구분선의 날짜를 잘못 합치는 것,
// zip 안의 부가 정보를 대화로 읽거나 깨진 zip 에서 죽는 것, 읽을 수 없는 파일과 링크가 없는 파일을 섞는 것, 50MB 가 넘는 대화를 읽는 것, 너무 긴 링크를 말없이 빼는 것
// jsdom 의 Blob 에는 arrayBuffer 가 없어 node 로 돌린다
import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';

import { parseKakaoExport } from '@/features/bulk-import/kakao-export';
import { EXPORT_MAX_BYTES } from '@/features/bulk-import/utils';

const parse = (text: string) => parseKakaoExport(new Blob([text]));

const IPHONE = `Talk_2026.11.11 02:04-1.txt
저장한 날짜 : 2026. 11. 17. 오후 10:47

2024년 9월 19일 목요일
2024. 9. 19. 오전 9:57, 가나 : https://a.example.com/1
2024. 9. 19. 오후 12:05, 다라 : 첫 줄
둘째 줄 https://b.example.com/2
`;

const IPHONE_LINKS = [
  {
    url: 'https://a.example.com/1',
    sender: '가나',
    sentAt: '2024-09-19T09:57:00+09:00',
  },
  {
    url: 'https://b.example.com/2',
    sender: '다라',
    sentAt: '2024-09-19T12:05:00+09:00',
  },
];

describe('parseKakaoExport', () => {
  it('iPhone 텍스트를 읽고, 이어지는 줄의 링크에 앞 메시지의 시각과 사람을 붙인다', async () => {
    expect(await parse(IPHONE)).toEqual({
      kind: 'links',
      links: IPHONE_LINKS,
      tooLongCount: 0,
    });
  });

  it.each([
    ['iPhone', '2024. 9. 19. 0:05, 가나', '2024. 9. 19. 13:05, 가나 🏠'],
    ['Android', '2024년 9월 19일 0:05, 가나', '2024년 9월 19일 13:05, 가나 🏠'],
  ])('%s — 24시간 표기도 읽는다', async (_, midnight, afternoon) => {
    expect(
      await parse(
        `${midnight} : https://a.example.com/1\n${afternoon} : https://b.example.com/2`,
      ),
    ).toEqual({
      kind: 'links',
      links: [
        {
          url: 'https://a.example.com/1',
          sender: '가나',
          sentAt: '2024-09-19T00:05:00+09:00',
        },
        {
          url: 'https://b.example.com/2',
          sender: '가나 🏠',
          sentAt: '2024-09-19T13:05:00+09:00',
        },
      ],
      tooLongCount: 0,
    });
  });

  it('Android — 날짜 구분선이 메시지 줄과 비슷해도 메시지로 읽지 않는다', async () => {
    const result = await parse(`가나 님과 카카오톡 대화
저장한 날짜 : 2026년 11월 17일 오후 11:01

2022년 5월 17일 오전 12:03
2022년 5월 17일 오전 12:03, 가나 : 이거 봐
https://a.example.com/1
2022년 5월 18일 오후 8:40
2022년 5월 18일 오후 8:40, 다라 : https://b.example.com/2`);

    expect(result).toEqual({
      kind: 'links',
      links: [
        {
          url: 'https://a.example.com/1',
          sender: '가나',
          sentAt: '2022-05-17T00:03:00+09:00',
        },
        {
          url: 'https://b.example.com/2',
          sender: '다라',
          sentAt: '2022-05-18T20:40:00+09:00',
        },
      ],
      tooLongCount: 0,
    });
  });

  it('Windows — 바로 위 날짜 구분선의 날짜를 쓴다 (BOM · CRLF 포함)', async () => {
    const result = await parse(
      `\uFEFF가나 님과 카카오톡 대화
저장한 날짜 : 2026-11-17 22:58:24

--------------- 2026년 1월 17일 토요일 ---------------
[가나] [오후 10:34] https://a.example.com/1
--------------- 2026년 1월 18일 일요일 ---------------
[다라] [오전 9:05] 이거
https://b.example.com/2`.replaceAll('\n', '\r\n'),
    );

    expect(result).toEqual({
      kind: 'links',
      links: [
        {
          url: 'https://a.example.com/1',
          sender: '가나',
          sentAt: '2026-01-17T22:34:00+09:00',
        },
        {
          url: 'https://b.example.com/2',
          sender: '다라',
          sentAt: '2026-01-18T09:05:00+09:00',
        },
      ],
      tooLongCount: 0,
    });
  });

  it('Mac csv — 따옴표 안의 줄바꿈 · 쉼표 · 따옴표를 메시지로 읽는다', async () => {
    const result = await parse(`Date,User,Message
2024-09-19 09:57:44,"가나","https://a.example.com/1"
2024-10-03 08:00:00,"다, 라","첫 줄, ""인용""
둘째 줄 https://b.example.com/2"
2024-10-03 08:01:00,"가나","https://c.example.com/3"
`);

    expect(result).toEqual({
      kind: 'links',
      links: [
        {
          url: 'https://a.example.com/1',
          sender: '가나',
          sentAt: '2024-09-19T09:57:44+09:00',
        },
        {
          url: 'https://b.example.com/2',
          sender: '다, 라',
          sentAt: '2024-10-03T08:00:00+09:00',
        },
        {
          url: 'https://c.example.com/3',
          sender: '가나',
          sentAt: '2024-10-03T08:01:00+09:00',
        },
      ],
      tooLongCount: 0,
    });
  });

  it('iPhone zip — 안의 txt 만 읽는다', async () => {
    const zip = zipSync({
      'Talk_1.txt': strToU8(IPHONE),
      'photo.jpg': new Uint8Array([1, 2, 3]),
      '__MACOSX/._Talk_1.txt': new Uint8Array([4, 5, 6]),
    });

    expect(await parseKakaoExport(new Blob([zip]))).toEqual({
      kind: 'links',
      links: IPHONE_LINKS,
      tooLongCount: 0,
    });
  });

  it('카톡 파일이지만 링크가 없으면 noLinks', async () => {
    expect(await parse('2024. 9. 19. 오전 9:57, 가나 : 안녕')).toEqual({
      kind: 'noLinks',
    });
    expect(await parse('Date,User,Message\n')).toEqual({ kind: 'noLinks' });
  });

  it('2,048자를 넘는 링크는 빼고 몇 개인지 알려 준다', async () => {
    const longest = 'https://a.com/'.padEnd(2048, 'x');

    expect(
      await parse(
        `2024. 9. 19. 오전 9:57, 가나 : ${longest} ${longest}x https://b.com`,
      ),
    ).toMatchObject({
      links: [{ url: longest }, { url: 'https://b.com' }],
      tooLongCount: 1,
    });
  });

  it('카톡 파일이 아니면 링크가 있어도 unreadable', async () => {
    expect(await parse('메모장에 적은 https://a.example.com/1')).toEqual({
      kind: 'unreadable',
    });
    expect(await parse('')).toEqual({ kind: 'unreadable' });
  });

  it('깨진 zip 과 txt 가 없는 zip 은 unreadable', async () => {
    const zip = zipSync({ 'photo.jpg': new Uint8Array([1, 2, 3]) });

    expect(await parseKakaoExport(new Blob([zip]))).toEqual({
      kind: 'unreadable',
    });
    expect(await parseKakaoExport(new Blob([zip.slice(0, 20)]))).toEqual({
      kind: 'unreadable',
    });
  });

  it('대화가 50MB 를 넘으면 zip 이든 아니든 tooLarge', async () => {
    const chat = new Uint8Array(EXPORT_MAX_BYTES + 1);

    expect(await parseKakaoExport(new Blob([chat]))).toEqual({
      kind: 'tooLarge',
    });
    expect(
      await parseKakaoExport(new Blob([zipSync({ 'Talk_1.txt': chat })])),
    ).toEqual({ kind: 'tooLarge' });
  });
});
