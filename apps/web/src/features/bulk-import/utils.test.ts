// 잡으려는 실패: 링크에 붙은 글 · 문장부호를 주소로 넣거나, 반대로 주소인 한글 · 괄호를 떼는 것,
// 이름만 비슷한 도메인(fake-coupang.com)을 그 사이트로 나누는 것,
// 쉼표로 이어 쓴 링크를 하나로 읽는 것, 주소가 아닌 것을 목록에 넣는 것, 상대도 보낸 링크가 '내가 보낸 링크'에서 빠지는 것,
// 여러 번 보낸 링크를 옛 자리에 두는 것, 거르면서 합쳐 중복 개수를 셀 수 없게 되는 것, 기간 경계를 기기 시간대로 잡는 것, 남은 개수와 같을 때 넘었다고 하는 것,
// 상위 폴더를 골랐는데 하위 폴더의 링크가 빠지거나 폴더 개수가 같은 주소를 두 번 세는 것, 두 폴더에 든 링크가 한쪽만 골랐을 때 빠지는 것,
// 다른 기기의 가이드를 보여 주는 것(특히 맥이라고 알리는 iPad), 알 수 없는 기기를 아무 기기로 정하는 것,
// 살짝 움직였는데 단계가 넘어가거나 · 미는 방향과 반대로 가거나 · 처음과 끝을 벗어나는 것
import { describe, expect, it } from 'vitest';

import type {
  BookmarkFolder,
  BookmarkLink,
} from '@/features/bulk-import/bookmark-export';
import type { KakaoLink } from '@/features/bulk-import/kakao-export';
import {
  canFilterBySender,
  countByFolder,
  countBySite,
  extractUrls,
  filterByFolders,
  filterBySites,
  filterKakaoLinks,
  type KakaoLinkFilter,
  overLimitCount,
  siteOf,
  stepAfterSwipe,
  SWIPE_MIN_DISTANCE,
  toKakaoTalkGuideKind,
  uniqueByUrl,
} from '@/features/bulk-import/utils';

describe('extractUrls', () => {
  it.each([
    ['글 사이', '이거 https://a.com/x 봐', 'https://a.com/x'],
    ['문장부호', 'https://a.com/x?!...', 'https://a.com/x'],
    ['ㅋㅋ', 'https://a.com/xㅋㅋㅋ', 'https://a.com/x'],
    ['도메인에 붙은 한글', 'https://a.com입니다', 'https://a.com'],
    ['경로에 붙은 한글', 'https://a.com/x입니다ㅎㅎ!', 'https://a.com/x'],
    ['괄호로 감쌈', '(https://a.com/x)를 봐', 'https://a.com/x'],
    ['이모지', 'https://a.com/x👍', 'https://a.com/x'],
    ['꺾쇠', '<https://a.com/x>', 'https://a.com/x'],
    ['낫표', '「https://a.com/x」를 봐', 'https://a.com/x'],
    ['별표', '**https://a.com/x**', 'https://a.com/x'],
    ['대문자 스킴', 'HTTPS://a.com/x', 'HTTPS://a.com/x'],
  ])('붙은 글을 뗀다 — %s', (_, text, expected) => {
    expect(extractUrls(text)).toEqual([expected]);
  });

  it.each([
    'https://namu.wiki/w/카카오톡',
    'https://namu.wiki/w/(여자)아이들',
    'https://a.com/search?q=맛집',
    'https://한글.kr/x',
    'https://youtu.be/abc-123_?t=90',
    'https://a.com/x/#part',
    'https://map.example.com/@37.5,127.0,15z',
  ])('주소의 일부는 남긴다 — %s', (url) => {
    expect(extractUrls(url)).toEqual([url]);
  });

  // 알고 있는 한계 — 주소 모양만으로는 `/abc이거`(붙은 글)와 `/Java언어`(문서 이름)를 가를 수 없어, 대화에 흔한 붙은 글을 떼는 쪽을 골랐다(#377)
  it.each([
    ['https://namu.wiki/w/Java언어', 'https://namu.wiki/w/Java'],
    ['https://namu.wiki/w/2024년', 'https://namu.wiki/w/2024'],
    ['https://a.com/search?q=iphone아이폰', 'https://a.com/search?q=iphone'],
  ])('영문 · 숫자 바로 뒤의 한글로 끝나는 주소는 잘린다 — %s', (url, cut) => {
    expect(extractUrls(url)).toEqual([cut]);
  });

  it('여러 개면 나온 순서대로 모두 뽑고, http(s) 가 없거나 주소가 빈 것은 뺀다', () => {
    expect(
      extractUrls(
        'http://a.com/1\nhttps://b.com/2 www.c.com ftp://d.com https://',
      ),
    ).toEqual(['http://a.com/1', 'https://b.com/2']);
  });
});

describe('extractUrls — 쉼표', () => {
  it('쉼표 바로 뒤에 http(s):// 가 오면 링크 두 개다', () => {
    expect(extractUrls('https://a.com/x,https://b.com/y,http://c.com')).toEqual(
      ['https://a.com/x', 'https://b.com/y', 'http://c.com'],
    );
  });
});

describe('extractUrls — 주소로 읽을 수 없는 것', () => {
  it('http(s) 로 시작해도 주소가 아니면 뺀다', () => {
    expect(
      extractUrls('https://a.com:99999/x https://?q=1 https://b.com'),
    ).toEqual(['https://b.com']);
  });
});

describe('siteOf', () => {
  it.each([
    ['https://youtu.be/a', 'youtube'],
    ['https://m.blog.naver.com/a/1', 'blog'],
    ['https://WWW.Instagram.com/p/a', 'instagram'],
    ['https://team.notion.site/a', 'notion'],
    ['https://link.coupang.com/a', 'shopping'],
    ['https://fake-coupang.com/a', 'etc'],
    ['https://coupang.com.evil.xyz/a', 'etc'],
    ['https://news.naver.com/a', 'etc'],
  ])('%s → %s', (url, site) => {
    expect(siteOf(url)).toBe(site);
  });
});

const link = (url: string, sender: string, sentAt: string): KakaoLink => ({
  url,
  sender,
  sentAt,
});

const ALL: KakaoLinkFilter = {
  sender: 'all',
  myName: '나',
  period: 'all',
  now: new Date('2026-12-23T12:00:00+09:00'),
};

const urls = (links: readonly KakaoLink[]) => links.map(({ url }) => url);

describe('filterKakaoLinks', () => {
  it('나중에 상대도 보낸 링크가 내가 보낸 링크에서 빠지지 않는다', () => {
    const links = [
      link('https://a.com', '나', '2026-12-01T09:00:00+09:00'),
      link('https://a.com', '상대', '2026-12-02T09:00:00+09:00'),
      link('https://b.com', '상대', '2026-12-03T09:00:00+09:00'),
    ];

    expect(filterKakaoLinks(links, { ...ALL, sender: 'mine' })).toEqual([
      links[0],
    ]);
  });

  it('최근에 보낸 순이고, 여러 번 보낸 링크는 합치면 가장 최근 것이 남는다', () => {
    const links = [
      link('https://a.com', '나', '2026-12-01T09:00:00+09:00'),
      link('https://b.com', '나', '2026-12-02T09:00:00+09:00'),
      link('https://a.com', '나', '2026-12-03T09:00:00+09:00'),
    ];

    const filtered = filterKakaoLinks(links, ALL);

    expect(filtered).toEqual([links[2], links[1], links[0]]);
    expect(uniqueByUrl(filtered)).toEqual([links[2], links[1]]);
  });

  it('같은 분에 보낸 링크는 나중에 보낸 것이 위다', () => {
    const sentAt = '2026-12-01T09:00:00+09:00';

    expect(
      urls(
        filterKakaoLinks(
          [
            link('https://a.com', '나', sentAt),
            link('https://b.com', '나', sentAt),
          ],
          ALL,
        ),
      ),
    ).toEqual(['https://b.com', 'https://a.com']);
  });

  it.each([
    ['1month', '2026-11-23T00:00:00+09:00', '2026-11-22T23:59:00+09:00'],
    ['3months', '2026-09-23T00:00:00+09:00', '2026-09-22T23:59:00+09:00'],
    ['1year', '2025-12-23T00:00:00+09:00', '2025-12-22T23:59:00+09:00'],
  ] as const)(
    '기간 %s — 한국 날짜 0시부터 넣는다',
    (period, inside, outside) => {
      const links = [
        link('https://out.com', '나', outside),
        link('https://in.com', '나', inside),
      ];

      expect(urls(filterKakaoLinks(links, { ...ALL, period }))).toEqual([
        'https://in.com',
      ]);
    },
  );
});

describe('필터 조합', () => {
  it('보낸 사람 · 기간을 함께 걸고, 사이트별 개수는 그 결과로 센다', () => {
    const filtered = filterKakaoLinks(
      [
        link('https://youtu.be/old', '나', '2026-10-01T09:00:00+09:00'),
        link('https://youtu.be/new', '나', '2026-12-01T09:00:00+09:00'),
        link('https://youtu.be/other', '상대', '2026-12-02T09:00:00+09:00'),
        link('https://a.com', '나', '2026-12-03T09:00:00+09:00'),
      ],
      { ...ALL, sender: 'mine', period: '1month' },
    );

    expect(urls(filtered)).toEqual(['https://a.com', 'https://youtu.be/new']);
    expect(countBySite(filtered)).toMatchObject({ youtube: 1, etc: 1 });
    expect(urls(filterBySites(filtered, new Set(['youtube'])))).toEqual([
      'https://youtu.be/new',
    ]);
  });
});

describe('canFilterBySender', () => {
  const links = [link('https://a.com', '홍길동 ', '2026-12-01T09:00:00+09:00')];

  it('앞뒤 공백만 다르면 같은 이름, 일부만 같으면 다른 이름이다', () => {
    expect(canFilterBySender(links, '홍길동')).toBe(true);
    expect(canFilterBySender(links, '길동')).toBe(false);
  });
});

describe('사이트별 개수와 필터', () => {
  const links = [
    { url: 'https://youtu.be/a' },
    { url: 'https://www.youtube.com/watch?v=b' },
    { url: 'https://a.com' },
  ];

  it('사이트마다 세고 없는 사이트는 0 이다', () => {
    expect(countBySite(links)).toEqual({
      youtube: 2,
      blog: 0,
      instagram: 0,
      notion: 0,
      shopping: 0,
      etc: 1,
    });
  });

  it('고른 사이트만 남기고, 하나도 고르지 않으면 비운다', () => {
    expect(filterBySites(links, new Set(['etc']))).toEqual([links[2]]);
    expect(filterBySites(links, new Set())).toEqual([]);
  });
});

describe('overLimitCount', () => {
  it('남은 개수까지는 0, 넘으면 넘은 만큼이다', () => {
    expect(overLimitCount(20, 20)).toBe(0);
    expect(overLimitCount(23, 20)).toBe(3);
  });
});

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0';

const APP = 'CheckOutApp/1.0.0';

describe('toKakaoTalkGuideKind', () => {
  it.each([
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9)', 5, 'androidWeb'],
    [`Mozilla/5.0 (Linux; Android 15; Pixel 9) ${APP}`, 5, 'androidApp'],
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5, 'iosWeb'],
    [`Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) ${APP}`, 5, 'iosApp'],
    [MAC, 5, 'iosWeb'],
    [`${MAC} ${APP}`, 5, 'iosApp'],
    [MAC, 0, 'mac'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 10, 'windows'],
    ['Mozilla/5.0 (X11; Linux x86_64)', 0, 'otherPc'],
    ['Mozilla/5.0 (X11; CrOS x86_64 14541.0.0)', 10, 'otherPc'],
    ['Mozilla/5.0 (X11; Linux x86_64)', 5, 'unknown'],
  ])('%s · 손가락 %i → %s', (userAgent, maxTouchPoints, expected) => {
    expect(toKakaoTalkGuideKind({ userAgent, maxTouchPoints })).toBe(expected);
  });
});

describe('stepAfterSwipe', () => {
  it.each([
    ['왼쪽으로 밀면 다음', 0, -SWIPE_MIN_DISTANCE, 1],
    ['오른쪽으로 밀면 이전', 1, SWIPE_MIN_DISTANCE, 0],
    ['조금 움직이면 그대로', 1, -SWIPE_MIN_DISTANCE + 1, 1],
    ['처음에서 이전은 그대로', 0, 200, 0],
    ['끝에서 다음은 그대로', 2, -200, 2],
  ])('%s', (_name, index, distance, expected) => {
    expect(stepAfterSwipe({ index, count: 3, distance })).toBe(expected);
  });
});

describe('북마크 폴더', () => {
  // 0 › 1 › 2, 3 은 따로 있는 폴더
  const folders: BookmarkFolder[] = [
    { id: 0, name: '북마크바', parentId: null },
    { id: 1, name: '개발', parentId: 0 },
    { id: 2, name: '읽기', parentId: 1 },
    { id: 3, name: '읽기', parentId: null },
  ];
  const bookmark = (url: string, folderId: number | null): BookmarkLink => ({
    url,
    title: null,
    folderId,
  });
  const links = [
    bookmark('https://a.com', 0),
    bookmark('https://b.com', 2),
    bookmark('https://a.com', 2),
    bookmark('https://b.com', 3),
    bookmark('https://c.com', null),
  ];

  it.each<[string, (number | null)[], string[]]>([
    [
      '상위 폴더는 하위 폴더까지',
      [0],
      ['https://a.com', 'https://b.com', 'https://a.com'],
    ],
    ['하위 폴더만', [2], ['https://b.com', 'https://a.com']],
    ['여러 개', [3, null], ['https://b.com', 'https://c.com']],
    ['고르지 않음', [], []],
  ])('고른 폴더의 링크만 남긴다 — %s', (_, selected, expected) => {
    expect(
      filterByFolders(links, folders, new Set(selected)).map(({ url }) => url),
    ).toEqual(expected);
  });

  it('폴더별 개수는 하위 폴더까지, 같은 주소는 하나로 센다', () => {
    expect(countByFolder(links, folders)).toEqual(
      new Map([
        [null, 1],
        [0, 2],
        [1, 2],
        [2, 2],
        [3, 1],
      ]),
    );
  });
});
