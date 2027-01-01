// 잡으려는 실패: 링크에 붙은 글 · 문장부호를 주소로 넣거나, 반대로 주소인 한글 · 괄호를 떼는 것,
// 이름만 비슷한 도메인(fake-coupang.com)을 그 사이트로 나누는 것,
// 쉼표로 이어 쓴 링크를 하나로 읽는 것, 주소가 아닌 것을 목록에 넣는 것, 상대도 보낸 링크가 '내가 보낸 링크'에서 빠지는 것,
// 여러 번 보낸 링크를 옛 자리에 두는 것, 거르면서 합쳐 중복 개수를 셀 수 없게 되는 것, 기간 경계를 기기 시간대로 잡는 것, 남은 개수와 같을 때 넘었다고 하는 것,
// 상위 폴더를 골랐는데 하위 폴더의 링크가 빠지거나 폴더 개수가 같은 주소를 두 번 세는 것, 두 폴더에 든 링크가 한쪽만 골랐을 때 빠지는 것,
// 다른 기기의 가이드를 보여 주는 것(특히 맥이라고 알리는 iPad), 알 수 없는 기기를 아무 기기로 정하는 것,
// 살짝 움직였는데 단계가 넘어가거나 · 미는 방향과 반대로 가거나 · 처음과 끝을 벗어나는 것,
// 휴대폰에서 [파일 올리기]가 파일 대신 카메라 · 사진을 먼저 보여 주거나, 맞는 파일을 흐리게 막는 것
import { describe, expect, it } from 'vitest';

import type {
  BookmarkFolder,
  BookmarkLink,
} from '@/features/bulk-import/bookmark-export';
import type { FoundExportLinks } from '@/features/bulk-import/export-file';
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
  toExportFileAccept,
  toKakaoTalkGuideKind,
  uniqueByUrl,
  checkInBatches,
  countSavableByFolder,
  excludedLinksMessage,
  IMPORT_SITES,
  indexLinkChecks,
  type LinkCheck,
  type LinkFilters,
  pickLinks,
  toggleFolder,
  toImportStep,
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

  it.each<[string, number[], string[]]>([
    ['상위 폴더만 켜져 있으면 바로 든 링크만', [0], ['https://a.com']],
    ['하위 폴더만', [2], ['https://b.com', 'https://a.com']],
    ['여러 개', [0, 3], ['https://a.com', 'https://b.com']],
    ['고르지 않음', [], []],
  ])('고른 폴더의 링크만 남긴다 — %s', (_, selected, expected) => {
    expect(
      filterByFolders(links, new Set(selected)).map(({ url }) => url),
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

// 고르기에서 잡으려는 실패: 필터를 걸기 전에 중복을 빼 개수가 틀리는 것(앞에 나온 같은 링크가 필터로 빠지면 뒤의 것까지 사라짐),
// 주소 모양만 다른 같은 링크를 둘로 세는 것, 1,000개를 넘긴 뒤 묶음의 결과가 다른 주소에 붙는 것,
// 폴더 칩의 개수와 담기는 개수가 어긋나는 것, 담을 수 없는 파일을 "이미 담아두었어요"로 알리는 것
const ALL_SITES = new Set(IMPORT_SITES.map(({ site }) => site));

const FILTERS: LinkFilters = {
  sender: 'all',
  myName: '나',
  period: 'all',
  now: new Date('2027-01-01T12:00:00+09:00'),
  folderIds: new Set(),
  sites: ALL_SITES,
};

/** 주소마다 [상태, linkKey] */
function checked(
  entries: Record<string, [LinkCheck['status'], string | null]>,
) {
  return indexLinkChecks(
    Object.entries(entries).map(([url, [status, linkKey]]) => ({
      url,
      status,
      linkKey,
    })),
  );
}

const YOUTUBE = 'https://youtu.be/a';
const YOUTUBE_LONG = 'https://www.youtube.com/watch?v=a';
const BLOG = 'https://velog.io/b';
const SAVED = 'https://example.com/saved';

describe('고르기 — 카카오톡', () => {
  const kakao: FoundExportLinks = {
    source: 'KAKAO_TALK',
    kind: 'links',
    tooLongCount: 0,
    links: [
      { url: YOUTUBE, sender: '상대', sentAt: '2026-06-01T10:00:00+09:00' },
      { url: YOUTUBE_LONG, sender: '나', sentAt: '2026-12-20T10:00:00+09:00' },
      { url: BLOG, sender: '나', sentAt: '2026-10-20T10:00:00+09:00' },
      { url: SAVED, sender: '나', sentAt: '2026-12-21T10:00:00+09:00' },
    ],
  };
  // 서버는 요청 안에서 뒤에 나온 같은 링크를 DUPLICATED 로 준다
  const checkedUrls = checked({
    [YOUTUBE]: ['NEW', 'yt-a'],
    [YOUTUBE_LONG]: ['DUPLICATED', 'yt-a'],
    [BLOG]: ['NEW', 'blog-b'],
    [SAVED]: ['ALREADY_SAVED', 'saved'],
  });

  it('주소 모양만 다른 링크와 이미 담은 링크를 중복으로 세고 뺀다', () => {
    const picked = pickLinks(kakao, checkedUrls, FILTERS);
    expect(picked.urls).toEqual([YOUTUBE, BLOG]);
    expect(picked.duplicateCount).toBe(2);
  });

  it('앞에 나온 같은 링크가 필터로 빠지면 내가 보낸 것은 남는다', () => {
    const picked = pickLinks(kakao, checkedUrls, {
      ...FILTERS,
      sender: 'mine',
    });
    expect(picked.urls).toEqual([YOUTUBE, BLOG]);
    expect(picked.duplicateCount).toBe(1);
  });

  it('기간을 줄이면 담을 개수와 중복 개수를 다시 센다', () => {
    const picked = pickLinks(kakao, checkedUrls, {
      ...FILTERS,
      period: '1month',
    });
    expect(picked.urls).toEqual([YOUTUBE]);
    expect(picked.duplicateCount).toBe(1);
  });

  it('사이트를 꺼도 사이트별 개수는 그대로고 담을 링크만 준다', () => {
    const picked = pickLinks(kakao, checkedUrls, {
      ...FILTERS,
      sites: new Set(['blog'] as const),
    });
    expect(picked.urls).toEqual([BLOG]);
    expect(picked.siteCounts).toMatchObject({ youtube: 1, blog: 1 });
    expect(picked.hasMatch).toBe(true);
  });
});

describe('고르기 — 북마크 폴더', () => {
  const folders: BookmarkFolder[] = [
    { id: 0, name: '북마크바', parentId: null },
    { id: 1, name: '하위', parentId: 0 },
    { id: 2, name: '다른 폴더', parentId: null },
  ];
  const link = (url: string, folderId: number | null): BookmarkLink => ({
    url,
    title: null,
    folderId,
  });
  const bookmarks: Extract<FoundExportLinks, { source: 'BROWSER_BOOKMARK' }> = {
    source: 'BROWSER_BOOKMARK',
    kind: 'links',
    tooLongCount: 0,
    folders,
    links: [
      link(YOUTUBE, 0),
      link(YOUTUBE_LONG, 1),
      link(BLOG, 1),
      link(SAVED, 2),
      link('https://example.com/loose', null),
    ],
  };
  const checkedUrls = checked({
    [YOUTUBE]: ['NEW', 'yt-a'],
    [YOUTUBE_LONG]: ['DUPLICATED', 'yt-a'],
    [BLOG]: ['NEW', 'blog-b'],
    [SAVED]: ['ALREADY_SAVED', 'saved'],
    'https://example.com/loose': ['NEW', 'loose'],
  });
  const pick = (folderIds: number[]) =>
    pickLinks(bookmarks, checkedUrls, {
      ...FILTERS,
      folderIds: new Set(folderIds),
    });

  it.each([0, 1, 2])(
    '폴더 %i 의 개수는 그 폴더만 골랐을 때 담기는 개수와 같다',
    (id) => {
      expect(countSavableByFolder(bookmarks, checkedUrls).get(id)).toBe(
        pick([...toggleFolder(folders, new Set(), id)]).urls.length,
      );
    },
  );

  it('폴더에 들지 않은 링크는 폴더를 모두 골랐을 때만 들어간다', () => {
    expect(pick([0, 1, 2]).urls).toContain('https://example.com/loose');
    expect(pick([0, 1]).urls).not.toContain('https://example.com/loose');
  });

  it('폴더를 모두 끄면 사이트가 모두 0개다', () => {
    const picked = pick([]);
    expect(picked.urls).toEqual([]);
    expect(Object.values(picked.siteCounts)).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it('하위 폴더를 끄면 그 링크만 빠지고 상위 폴더에 바로 든 링크는 남는다', () => {
    const off = toggleFolder(folders, new Set([0, 1, 2]), 1);
    expect([...off]).toEqual([0, 2]);
    expect(pick([...off]).urls).toEqual([YOUTUBE]);
  });

  it('상위 폴더를 켜고 끄면 하위 폴더도 함께 바뀐다', () => {
    expect([...toggleFolder(folders, new Set([0, 1, 2]), 0)]).toEqual([2]);
    expect([...toggleFolder(folders, new Set([2]), 0)].toSorted()).toEqual([
      0, 1, 2,
    ]);
  });
});

describe('checkInBatches', () => {
  it('1,000개씩 차례로 보내고, 묶음이 달라도 같은 링크를 하나로 본다', async () => {
    const urls = Array.from({ length: 2_001 }, (_, i) => `https://a.com/${i}`);
    const sizes: number[] = [];
    const checks = await checkInBatches(urls, 1_000, (batch) => {
      sizes.push(batch.length);
      return Promise.resolve({
        results: batch.map((url, index) => ({
          index,
          status: 'NEW' as const,
          // 마지막 주소는 첫 주소와 같은 링크다
          linkKey: url.endsWith('/2000') ? 'https://a.com/0' : url,
        })),
      });
    });
    expect(sizes).toEqual([1_000, 1_000, 1]);
    expect(checks.map(({ url }) => url)).toEqual(urls);

    const found: FoundExportLinks = {
      source: 'NOTION',
      kind: 'links',
      tooLongCount: 0,
      links: urls.map((url) => ({ url, title: null })),
    };
    const picked = pickLinks(found, indexLinkChecks(checks), FILTERS);
    expect(picked.urls).toHaveLength(2_000);
    expect(picked.duplicateCount).toBe(1);
  });
});

describe('toImportStep', () => {
  const found = (urls: string[], tooLongCount = 0): FoundExportLinks => ({
    source: 'NOTION',
    kind: 'links',
    tooLongCount,
    links: urls.map((url) => ({ url, title: null })),
  });

  it('확인을 마치기 전에는 찾는 중이다', () => {
    expect(toImportStep(undefined, undefined).kind).toBe('finding');
    expect(toImportStep(found([BLOG]), undefined).kind).toBe('finding');
  });

  it('모두 이미 담았을 때만 그렇게 알린다', () => {
    expect(
      toImportStep(found([SAVED]), checked({ [SAVED]: ['ALREADY_SAVED', 's'] }))
        .kind,
    ).toBe('allSaved');
    const noLinks = { kind: 'failed', failure: 'noLinks' };
    expect(
      toImportStep(found([BLOG]), checked({ [BLOG]: ['INVALID', null] })),
    ).toEqual(noLinks);
    expect(toImportStep(found([], 3), undefined)).toEqual(noLinks);
  });
});

it.each([
  [0, 0, null],
  [2, 0, '중복 링크 2개는 제외했어요.'],
  [0, 3, '주소가 너무 긴 링크 3개는 제외했어요.'],
  [2, 3, '중복 링크 2개와 주소가 너무 긴 링크 3개는\n제외했어요.'],
])('중복 %i개 · 너무 긴 것 %i개의 안내', (duplicate, tooLong, message) => {
  expect(excludedLinksMessage(duplicate, tooLong)).toBe(message);
});

describe('toExportFileAccept', () => {
  it('안드로이드는 사진 · 동영상을 뺀다 — 비우면 앱 웹뷰가 카메라 · 사진만 보여 준다', () => {
    const accept = toExportFileAccept(
      'Mozilla/5.0 (Linux; Android 13; SM-G991N) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36',
    );
    expect(accept).toBe('application/*,text/*');
  });

  it('iPhone 은 내보낸 파일의 확장자만 받는다 — 비우면 사진 · 카메라 메뉴가 먼저 뜬다', () => {
    const accept = toExportFileAccept(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
    );
    expect(accept).toBe('.zip,.txt,.csv');
  });

  it('PC 는 형식을 막지 않는다', () => {
    const accept = toExportFileAccept(
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    );
    expect(accept).toBe('');
  });
});
