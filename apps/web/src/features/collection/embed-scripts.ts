/**
 * 인스타그램 · X 공식 임베드 스크립트가 창에 다는 값 (결정 기록 0018).
 * 스크립트는 상세의 임베드 컴포넌트가 `next/script` 로 싣고, 여기는 실린 값을 좁혀 게시물을 그리는 일만 한다.
 * 창 값은 외부 스크립트가 다는 것이라 모양을 믿지 않고 하나씩 확인한다.
 */

export const X_WIDGETS_SCRIPT = 'https://platform.twitter.com/widgets.js';
export const INSTAGRAM_EMBED_SCRIPT = 'https://www.instagram.com/embed.js';

interface XWidgets {
  createTweet: (
    postId: string,
    target: HTMLElement,
    options: Record<string, string | boolean>,
  ) => Promise<HTMLElement | undefined>;
}

interface InstagramEmbeds {
  process: () => void;
}

function readObject(owner: object, key: string) {
  const value: unknown = Reflect.get(owner, key);
  return typeof value === 'object' && value !== null ? value : null;
}

function hasFunction(owner: object, key: string) {
  return typeof Reflect.get(owner, key) === 'function';
}

function xWidgets(): XWidgets | null {
  const twttr = readObject(window, 'twttr');
  const widgets = twttr === null ? null : readObject(twttr, 'widgets');
  if (widgets === null || !hasFunction(widgets, 'createTweet')) return null;
  // 단언: 바로 위에서 createTweet 이 함수인 것을 확인했다 — 인자 · 반환 모양은 X 공식 문서(widgets.createTweet)를 따른다
  return widgets as XWidgets;
}

function instagramEmbeds(): InstagramEmbeds | null {
  const instgrm = readObject(window, 'instgrm');
  const embeds = instgrm === null ? null : readObject(instgrm, 'Embeds');
  if (embeds === null || !hasFunction(embeds, 'process')) return null;
  // 단언: 바로 위에서 process 가 함수인 것을 확인했다
  return embeds as InstagramEmbeds;
}

/**
 * X 게시물을 `target` 안에 그린다. 게시물이 지워졌거나 비공개면 X 스크립트가 아무것도 그리지 않고 끝나 false.
 * 추적 끄기(`dnt`)를 켜고, 답글 위 원글은 보이지 않는다
 */
export async function renderXPost(target: HTMLElement, postId: string) {
  const widgets = xWidgets();
  if (widgets === null) return false;
  const post = await widgets.createTweet(postId, target, {
    dnt: true,
    lang: 'ko',
    align: 'center',
    conversation: 'none',
  });
  return post !== undefined;
}

/**
 * 인스타그램 게시물을 `target` 안에 그린다(캡션 포함). 공식 스크립트가 블록 인용을 iframe 으로 바꾼다.
 * 스크립트가 실리지 않았으면 false. 게시물을 못 불러와도 iframe 안에 인스타그램 안내가 뜰 뿐 알려 주지 않는다 —
 * 그려지지 않는 경우는 임베드 컴포넌트가 제한 시간(5초, X 와 같음)으로 실패를 정한다
 */
export function renderInstagramPost(target: HTMLElement, permalink: string) {
  const embeds = instagramEmbeds();
  if (embeds === null) return false;
  const quote = document.createElement('blockquote');
  quote.className = 'instagram-media';
  quote.dataset.instgrmPermalink = permalink;
  quote.dataset.instgrmCaptioned = '';
  quote.dataset.instgrmVersion = '14';
  target.replaceChildren(quote);
  embeds.process();
  return true;
}
