import { useEffect, useRef } from 'react';

import {
  clampImageZoom,
  IMAGE_ZOOM_PROPERTY,
  isDoubleTap,
  type Point,
  toggleImageZoom,
} from '@/features/collection/utils';

/**
 * 두 손가락으로 벌리거나 두 번 눌러 이미지를 키운다 (시안 "이미지 크게보기").
 * 브라우저 확대를 쓰지 않는다 — 화면 전체가 커져 X 까지 밀려난다. 이미지의 폭만 키우고(`--image-zoom`),
 * 넘친 곳은 틀을 스크롤해서 본다. 그래서 긴 캡처를 내려 보는 것과 키운 이미지를 옮겨 보는 것이 같은 스크롤이다.
 * 틀에는 `touch-pan-x touch-pan-y` 를 걸어 한 손가락 스크롤은 브라우저가 맡고, 두 손가락은 여기서 받는다.
 */
export function useImageZoom() {
  const frameRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);

  // 손가락을 따라가는 값이라 다시 그리지 않고 바로 붙인다. `touchmove` 는 취소할 수 있게(passive 아님) 직접 듣는다(C-18)
  useEffect(() => {
    const frame = frameRef.current;
    const image = imageRef.current;
    if (frame === null || image === null) return;

    let zoom = 1;
    let pinch: { distance: number; zoom: number; anchor: Point } | null = null;
    let lastTap: { time: number; at: Point } | null = null;

    /** 화면의 한 점이 이미지의 어디인가 — 왼쪽 위가 0, 오른쪽 아래가 1 */
    const toAnchor = (at: Point): Point => {
      const rect = image.getBoundingClientRect();
      return {
        x: (at.x - rect.left) / rect.width,
        y: (at.y - rect.top) / rect.height,
      };
    };

    /** 이미지의 `anchor` 가 화면의 `at` 에 그대로 있게 키운다. 끝을 넘는 스크롤은 브라우저가 막는다 */
    const zoomTo = (next: number, anchor: Point, at: Point) => {
      zoom = clampImageZoom(next);
      image.style.setProperty(IMAGE_ZOOM_PROPERTY, String(zoom));
      const rect = image.getBoundingClientRect();
      frame.scrollLeft += rect.left + anchor.x * rect.width - at.x;
      frame.scrollTop += rect.top + anchor.y * rect.height - at.y;
    };

    const handleTouchStart = ({ touches }: TouchEvent) => {
      if (touches.length !== 2) {
        pinch = null;
        return;
      }
      const { center, distance } = touchPair(touches);
      pinch = { distance, zoom, anchor: toAnchor(center) };
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (pinch === null || event.touches.length !== 2) return;
      if (event.cancelable) event.preventDefault();
      const { center, distance } = touchPair(event.touches);
      zoomTo((pinch.zoom * distance) / pinch.distance, pinch.anchor, center);
    };

    const handleTouchEnd = () => {
      pinch = null;
    };

    // 스크롤 · 두 손가락에는 `click` 이 오지 않아, 누른 것만 센다. iOS 는 `dblclick` 을 주지 않을 때가 있어 직접 잰다
    const handleClick = (event: MouseEvent) => {
      const tap = {
        time: event.timeStamp,
        at: { x: event.clientX, y: event.clientY },
      };
      if (lastTap === null || !isDoubleTap(lastTap, tap)) {
        lastTap = tap;
        return;
      }
      lastTap = null;
      zoomTo(toggleImageZoom(zoom), toAnchor(tap.at), tap.at);
    };

    frame.addEventListener('touchstart', handleTouchStart, { passive: true });
    frame.addEventListener('touchmove', handleTouchMove, { passive: false });
    frame.addEventListener('touchend', handleTouchEnd);
    frame.addEventListener('touchcancel', handleTouchEnd);
    frame.addEventListener('click', handleClick);
    return () => {
      frame.removeEventListener('touchstart', handleTouchStart);
      frame.removeEventListener('touchmove', handleTouchMove);
      frame.removeEventListener('touchend', handleTouchEnd);
      frame.removeEventListener('touchcancel', handleTouchEnd);
      frame.removeEventListener('click', handleClick);
    };
  }, []);

  return { frameRef, imageRef };
}

/** 두 손가락의 가운데와 거리 */
function touchPair([first, second]: TouchList) {
  return {
    center: {
      x: (first.clientX + second.clientX) / 2,
      y: (first.clientY + second.clientY) / 2,
    },
    distance: Math.hypot(
      first.clientX - second.clientX,
      first.clientY - second.clientY,
    ),
  };
}
