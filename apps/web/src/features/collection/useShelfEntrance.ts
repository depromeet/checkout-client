'use client';

import { useLayoutEffect, useRef } from 'react';

/** 탭 세션의 첫 컬렉션 방문만 재생한다 — 라우트 캐시에서 화면이 제거돼도 다시 재생하지 않는다. */
const VISITED_KEY = 'checkout.collectionEntranceVisited';
const ROW_SELECTOR = '[data-shelf-entrance-row]';
const PART_SELECTOR = '[data-shelf-entrance-part]';
/** 전달된 index.html: 선반이 98% 보이면 시작. 느린 이미지의 대기는 로그인과 같이 3초로 제한한다. */
const VISIBLE_RATIO = 0.98;
const IMAGE_WAIT_LIMIT_MS = 3_000;

/**
 * 첫 방문에 있던 대체 그래픽만 관찰한다. 새로 생긴 빈 칸 · 탭 복귀 · 스크롤 복귀에는 모션을 걸지 않는다.
 * 기본 화면은 완성 상태이고, 관찰할 수 있는 첫 방문에만 DOM의 모션 상태를 잠시 붙인다.
 * React Activity가 화면을 숨기면 대기 · 재생을 끝내고 완성 상태로 돌려놓는다.
 */
export function useShelfEntrance() {
  const sceneRef = useRef<HTMLElement>(null);
  // 저장소를 막은 브라우저에서도 Activity로 숨겼다 돌아올 때는 반복하지 않는다.
  const visitedRef = useRef(false);

  useLayoutEffect(() => {
    const scene = sceneRef.current;
    if (scene === null) return;

    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    let motionPreference: MediaQueryList | null = null;
    const parts: HTMLElement[] = [];
    const timers = new Set<number>();

    const finishPart = (part: HTMLElement) => {
      part.removeAttribute('data-entrance');
    };
    const finishAll = () => {
      if (observer !== null) observer.disconnect();
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
      parts.forEach(finishPart);
    };
    const handleMotionChange = () => {
      if (motionPreference !== null && motionPreference.matches) finishAll();
    };
    // 키보드로 링크에 바로 들어오면 보이지 않는 링크에 포커스를 남기지 않는다.
    const handleFinish = (event: Event) => {
      if (!(event.target instanceof Element)) return;
      const part = event.target.closest<HTMLElement>(PART_SELECTOR);
      if (part !== null && scene.contains(part)) finishPart(part);
    };

    // Strict Mode의 시험용 setup→cleanup은 방문으로 세지 않는다. 실제 화면을 칠하기 전에 준비한다.
    queueMicrotask(() => {
      if (cancelled || visitedRef.current) return;
      visitedRef.current = true;
      try {
        if (window.sessionStorage.getItem(VISITED_KEY) === '1') return;
        window.sessionStorage.setItem(VISITED_KEY, '1');
      } catch {
        // 저장할 수 없으면 이 화면이 유지되는 동안만 한 번으로 제한한다.
      }
      if (
        typeof IntersectionObserver === 'undefined' ||
        typeof window.matchMedia !== 'function'
      )
        return;
      motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
      if (motionPreference.matches) return;

      const rows = Array.from(
        scene.querySelectorAll<HTMLElement>(ROW_SELECTOR),
      );
      parts.push(...scene.querySelectorAll<HTMLElement>(PART_SELECTOR));
      parts.forEach((part) => {
        part.dataset.entrance = 'pending';
      });
      scene.addEventListener('animationend', handleFinish);
      scene.addEventListener('focusin', handleFinish);
      motionPreference.addEventListener('change', handleMotionChange);

      // `data-bottom-bar` 는 담기 버튼에도 있다 — 화면 폭을 다 가리는 하단 탭만 잰다
      const bottomNav =
        document.querySelector<HTMLElement>('[data-bottom-nav]');
      const bottomInset =
        bottomNav === null
          ? 0
          : Math.ceil(bottomNav.getBoundingClientRect().height);
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (
              !entry.isIntersecting ||
              entry.intersectionRatio < VISIBLE_RATIO
            )
              continue;
            if (observer !== null) observer.unobserve(entry.target);
            const rowParts = Array.from(
              entry.target.querySelectorAll<HTMLElement>(PART_SELECTOR),
            );
            const images = Array.from(entry.target.querySelectorAll('img'));
            const timer = window.setTimeout(() => {
              rowParts.forEach(finishPart);
              timers.delete(timer);
            }, IMAGE_WAIT_LIMIT_MS);
            timers.add(timer);
            void Promise.all(
              images.map((image) =>
                image.complete || typeof image.decode !== 'function'
                  ? Promise.resolve()
                  : image.decode().catch(() => undefined),
              ),
            ).then(() => {
              window.clearTimeout(timer);
              timers.delete(timer);
              if (cancelled) return;
              rowParts.forEach((part) => {
                if (part.dataset.entrance === 'pending')
                  part.dataset.entrance = 'playing';
              });
            });
          }
        },
        {
          threshold: VISIBLE_RATIO,
          rootMargin: `0px 0px -${bottomInset}px 0px`,
        },
      );
      for (const row of rows) {
        if (row.querySelector(PART_SELECTOR) !== null) observer.observe(row);
      }
    });

    return () => {
      cancelled = true;
      finishAll();
      scene.removeEventListener('animationend', handleFinish);
      scene.removeEventListener('focusin', handleFinish);
      if (motionPreference !== null)
        motionPreference.removeEventListener('change', handleMotionChange);
    };
  }, []);

  return sceneRef;
}
