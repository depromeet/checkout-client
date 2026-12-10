'use client';

import Script from 'next/script';
import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';

import { CaretDownIcon } from '@/components/icons/CaretDownIcon';
import { LoadingIndicator } from '@/components/loading-indicator/LoadingIndicator';
import {
  INSTAGRAM_EMBED_SCRIPT,
  X_WIDGETS_SCRIPT,
  renderInstagramPost,
  renderXPost,
} from '@/features/collection/embed-scripts';
import type { EmbedKind } from '@/features/collection/utils';
import { cn } from '@/lib/cn';

interface CollectionItemEmbedProps {
  kind: EmbedKind;
  /** X 는 게시물 번호, 인스타그램은 게시물 주소 (`embedTarget`) */
  source: string;
  /** 불러오지 못하면 부르는 쪽이 대체 이미지와 실패 안내로 바꾼다 */
  onFail: () => void;
}

const SCRIPT_SRC: Record<EmbedKind, string> = {
  X: X_WIDGETS_SCRIPT,
  INSTAGRAM: INSTAGRAM_EMBED_SCRIPT,
};

/** 접혔을 때 보이는 높이 — 기본 이미지 자리와 같다 */
const COLLAPSED_HEIGHT = 192;

/**
 * 상세를 연 뒤 이 시간 안에 게시물이 그려지지 않으면 불러오지 못한 것으로 본다 — 시안 · PRD 에 값이 없어 디자인과 정했다(#152 리뷰).
 * 인스타그램은 실패를 알려 주지 않고, X 도 iframe 안쪽 요청이 막히면 결과가 영영 오지 않아 로딩 표시만 남는다
 */
const EMBED_LOAD_TIMEOUT_MS = 5_000;

/**
 * 저장물 상세 이미지 자리의 인스타그램 · X 게시물 임베드 (PRD IMPORT-05 12/5 확정, 결정 기록 0018).
 * 시안: 불러오는 중 2982:44035 · 성공 접힘 2982:44647 · 펼침 3177:30689.
 * - 불러오는 중: 이미지 자리(192) 가운데 로딩 표시(24). 나머지 상세는 그대로 쓴다.
 * - 성공: 192 로 잘라 보이고 아래 가운데 [펼치기](잘린 부분 위에 겹침). 펼치면 게시물 높이 그대로(캡션까지) [접기]. 192 보다 짧으면 버튼이 없다.
 *   펼친 [접기]는 게시물 아래 바깥에 둔다 — 시안처럼 겹치면 게시물 맨 아래 줄(X 버튼 줄 · 인스타 캡션)을 가린다(#202).
 *   시안은 회색 자리라 가릴 내용이 없었다. 위치는 디자인 답변으로 정함(Figma 댓글 12/10) — 시안 3177:30689(12/10 15:50)도 이미지 아래 버튼 줄(위아래 `spacing/8`)로 바뀜.
 *   버튼 아래 8 은 상세 본문 위 여백(24 = 8 + 본문 16)에 이미 들어 있어 위에만 둔다
 * - 불러오지 못함(스크립트가 실리지 않음 · X 게시물이 지워졌거나 비공개): `onFail` — 부르는 쪽이 기본 이미지 자리로 바꾼다.
 *   두 플랫폼 모두 5초 안에 게시물이 그려지지 않으면 불러오지 못한 것으로 본다(`EMBED_LOAD_TIMEOUT_MS`).
 *   지워졌거나 비공개인 게시물은 iframe 안에 인스타그램 안내가 그려져 성공으로 보인다 — 알 수 있는 방법이 없다.
 * 스크립트는 이 컴포넌트가 그려질 때만 싣는다 — 임베드 대상이 아니면 Meta · X 에 요청하지 않는다.
 */
export function CollectionItemEmbed({
  kind,
  source,
  onFail,
}: CollectionItemEmbedProps) {
  const [scriptReady, setScriptReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [overflows, setOverflows] = useState(false);
  const postRef = useRef<HTMLDivElement>(null);
  const regionId = useId();
  const fail = useEffectEvent(onFail);

  // 외부 스크립트(서드파티)가 그리는 게시물이라 효과에서 부른다(C-18)
  useEffect(() => {
    const host = postRef.current;
    if (!scriptReady || host === null) return;
    // 그릴 때마다 새 칸에 그린다 — Strict Mode 로 두 번 돌거나 늦게 끝난 앞 요청이 지금 칸에 끼어들지 않게
    const slot = document.createElement('div');
    host.replaceChildren(slot);
    let active = true;
    const handleLoaded = () => {
      if (active) setLoaded(true);
    };
    const handleFailed = () => {
      if (active) fail();
    };

    if (kind === 'X') {
      renderXPost(slot, source).then(
        (drawn) => (drawn ? handleLoaded() : handleFailed()),
        handleFailed,
      );
      return () => {
        active = false;
        slot.remove();
      };
    }

    // 인스타그램은 블록 인용을 높이 0 인 iframe 으로 바꾸고, 게시물을 다 그린 iframe 이 알려 준 높이를 붙인다.
    // iframe 의 load 는 그보다 먼저 와 빈 칸이 잠깐 보인다 — 높이가 생기면 성공으로 본다
    const frameSize = new ResizeObserver((entries) => {
      if (entries.some((entry) => entry.contentRect.height > 0)) {
        frameSize.disconnect();
        handleLoaded();
      }
    });
    const frameAdded = new MutationObserver(() => {
      const frame = slot.querySelector('iframe');
      if (frame === null) return;
      frameAdded.disconnect();
      frameSize.observe(frame);
    });
    frameAdded.observe(slot, { childList: true, subtree: true });
    if (!renderInstagramPost(slot, source)) handleFailed();
    return () => {
      active = false;
      frameAdded.disconnect();
      frameSize.disconnect();
      slot.remove();
    };
  }, [scriptReady, kind, source]);

  // 제한 시간 안에 그려지지 않으면 실패로 본다 — 그려지면(`loaded`) 타이머를 지운다
  useEffect(() => {
    if (loaded) return;
    const timer = window.setTimeout(() => fail(), EMBED_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [loaded]);

  // 게시물 높이는 스크립트가 정하고 그 뒤로도 바뀐다 — 접힌 높이보다 길 때만 [펼치기]를 둔다
  useEffect(() => {
    const host = postRef.current;
    if (host === null) return;
    const observer = new ResizeObserver(() =>
      setOverflows(host.scrollHeight > COLLAPSED_HEIGHT),
    );
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const showsToggle = loaded && overflows;

  return (
    <div className="relative">
      <Script
        src={SCRIPT_SRC[kind]}
        onReady={() => setScriptReady(true)}
        onError={onFail}
      />
      {/* ⚠️ C-56 예외: 시안 콘텐츠 상세 미디어 높이(192px) — 기본 이미지 자리(CollectionItemDetailMedia)와 같다 */}
      <div
        id={regionId}
        aria-busy={!loaded}
        className={cn(
          'overflow-hidden rounded-12',
          !loaded && 'h-[192px]',
          loaded && !expanded && 'max-h-[192px]',
        )}
      >
        {/* 공식 스크립트는 게시물에 고정 폭 · 바깥 여백을 인라인 스타일로 단다(X 최대 550, 인스타그램 최소 326 · 최대 540 · 여백 · 테두리).
            기본 이미지 자리와 가로를 맞추려고 그 값만 덮어 칸 폭을 꽉 채운다 — 인라인 스타일이라 !important 가 필요하다 */}
        <div
          ref={postRef}
          className={cn(
            '[&_.twitter-tweet]:my-0! [&_.twitter-tweet]:w-full! [&_.twitter-tweet]:max-w-none!',
            '[&_iframe]:m-0! [&_iframe]:w-full! [&_iframe]:max-w-none! [&_iframe]:min-w-0! [&_iframe]:rounded-none! [&_iframe]:border-0!',
          )}
        />
      </div>
      {/* 불러오는 동안 게시물을 숨기지 않고 흰 바탕으로 덮는다 — 인스타그램은 보이지 않는 iframe 의 높이를 알려 주지 않는다 */}
      {loaded ? null : (
        <div className="absolute inset-0 flex items-center justify-center rounded-12 bg-white">
          <LoadingIndicator size={24} />
        </div>
      )}
      {showsToggle ? (
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={regionId}
          onClick={() => setExpanded((value) => !value)}
          className={cn(
            'flex h-dimension-40 w-fit items-center gap-4 rounded-12 border border-gray-100 bg-white pr-12 pl-16 typo-label-1-normal-medium text-gray-900 shadow-normal-small',
            expanded
              ? 'mx-auto mt-8'
              : 'absolute bottom-12 left-1/2 -translate-x-1/2',
          )}
        >
          {expanded ? '접기' : '펼치기'}
          <CaretDownIcon
            className={cn('size-dimension-20', expanded && 'rotate-180')}
          />
        </button>
      ) : null}
    </div>
  );
}
