'use client';

/**
 * 로그인 진입 모션 — 디자인 파트가 준 최종안. 집(지붕 · 몸체) → 선반 → 폴더 → 폴더 속 카드 → 로고 순서로 나타난다.
 * 이미지를 다 받은 뒤 한 번 재생하고, '동작 줄이기' 설정이면 모션 없이 완성 화면을 보인다.
 * 3초 안에 다 받지 못해도 모션 없이 완성 화면을 보인다 — 늦게 받은 조각은 도착하는 대로 나타난다.
 * 좌표 · 시작 시간은 `features/auth/login-intro.ts` 표에(집 · 로고를 따로 Figma 정지 화면 자리로 맞춤), 키프레임 · 길이 · 이징은 `globals.css` 의 `--animate-login-*` 에 시안 숫자 그대로 있다.
 * 에셋은 시안의 4배 PNG(합쳐 104KB)라 크기별로 다시 만들지 않고 원본을 그대로 쓴다(`unoptimized`).
 */
import Image, { type StaticImageData } from 'next/image';
import { useEffect, useRef, useState } from 'react';

import body from '@/features/auth/assets/login-intro/body.png';
import folderStraightBack from '@/features/auth/assets/login-intro/folder-straight-back.png';
import folderStraightCard from '@/features/auth/assets/login-intro/folder-straight-card.png';
import folderStraightFront from '@/features/auth/assets/login-intro/folder-straight-front.png';
import folderTiltBack from '@/features/auth/assets/login-intro/folder-tilt-back.png';
import folderTiltCard from '@/features/auth/assets/login-intro/folder-tilt-card.png';
import folderTiltFront from '@/features/auth/assets/login-intro/folder-tilt-front.png';
import logo from '@/features/auth/assets/login-intro/logo.png';
import roof from '@/features/auth/assets/login-intro/roof-red.png';
import shelf from '@/features/auth/assets/login-intro/shelf.png';
import {
  LOGIN_INTRO_BODY,
  LOGIN_INTRO_CARD_CLIP,
  LOGIN_INTRO_FOLDERS,
  LOGIN_INTRO_HOUSE_FIT,
  LOGIN_INTRO_LOGO,
  LOGIN_INTRO_LOGO_FIT,
  LOGIN_INTRO_ROOF,
  LOGIN_INTRO_SHELVES,
} from '@/features/auth/login-intro';
import {
  LOGIN_INTRO_SCENE_STYLE,
  toLoginIntroStyle,
} from '@/features/auth/utils';

const FOLDER_IMAGES: Record<
  (typeof LOGIN_INTRO_FOLDERS)[number]['kind'],
  Record<'back' | 'card' | 'front', StaticImageData>
> = {
  straight: {
    back: folderStraightBack,
    card: folderStraightCard,
    front: folderStraightFront,
  },
  tilt: { back: folderTiltBack, card: folderTiltCard, front: folderTiltFront },
};

/**
 * 이미지를 기다리는 최대 시간. dev 에서 잰 그래픽 표시 중앙값은 제한 없음 0.38초 · 지연 150ms 1.6Mbps 2.66초 ·
 * 지연 400ms 0.4Mbps 9.40초 — 느린 망까지 모션을 살리고 아주 느린 망에서 그래픽 자리가 오래 비지 않게 한다(#111)
 */
const LOGIN_INTRO_WAIT_LIMIT_MS = 3_000;

/** 기다림 · 모션 재생 · 모션 없는 완성 화면(제한 시간을 넘김) */
type LoginIntroPhase = 'waiting' | 'playing' | 'still';

/** 이미 받았거나 받기를 마치면(실패해도) 풀린다 — 실패한 이미지 하나 때문에 화면이 비어 있지 않게 */
function waitForImage(image: HTMLImageElement) {
  if (image.complete) return Promise.resolve();
  return new Promise<void>((resolve) => {
    image.addEventListener('load', () => resolve(), { once: true });
    image.addEventListener('error', () => resolve(), { once: true });
  });
}

export function LoginIntro() {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<LoginIntroPhase>('waiting');

  // 이미지를 다 받은 뒤 재생한다 — 받는 대로 하나씩 보이면 모션 순서가 깨진다.
  // 제한 시간을 넘기면 재생하지 않는다 — 늦게 재생하면 버튼을 누르려던 사람 앞에서 그림이 움직이기 시작한다.
  // 애니메이션은 motion-safe:group-data-ready: 로만 건다 — data-ready 가 붙어야 재생하고, '동작 줄이기' 설정이면
  // 아예 걸리지 않아 완성 화면을 보인다(motion-reduce:animate-none 으로 끄면 group-data-ready: 선택자가 더 세서 지지 않는다)
  useEffect(() => {
    const scene = sceneRef.current;
    if (scene === null) return;
    let isCancelled = false;
    const images = Array.from(scene.querySelectorAll('img'));
    void Promise.all(images.map(waitForImage)).then(() => {
      if (!isCancelled)
        setPhase((current) => (current === 'waiting' ? 'playing' : current));
    });
    const timer = window.setTimeout(() => {
      setPhase((current) => (current === 'waiting' ? 'still' : current));
    }, LOGIN_INTRO_WAIT_LIMIT_MS);
    return () => {
      isCancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <div
      ref={sceneRef}
      className="group relative w-full"
      style={LOGIN_INTRO_SCENE_STYLE}
      data-ready={phase === 'playing' ? '' : undefined}
      data-still={phase === 'still' ? '' : undefined}
    >
      {/* 받기 전에는 그림만 투명하게 숨긴다. data-still 이면 애니메이션 없이 보인다 — visibility 로 숨기면 로고 제목(h1)도 화면 낭독기에서 빠진다 */}
      <div className="absolute inset-0 opacity-0 group-data-ready:opacity-100 group-data-still:opacity-100">
        <div
          className="absolute motion-safe:group-data-ready:animate-login-body"
          style={toLoginIntroStyle(LOGIN_INTRO_BODY, LOGIN_INTRO_HOUSE_FIT)}
        >
          <Image src={body} alt="" fill unoptimized loading="eager" />
        </div>
        <div
          className="absolute motion-safe:group-data-ready:animate-login-roof"
          style={toLoginIntroStyle(LOGIN_INTRO_ROOF, LOGIN_INTRO_HOUSE_FIT)}
        >
          <Image src={roof} alt="" fill unoptimized loading="eager" />
        </div>

        {LOGIN_INTRO_FOLDERS.map((folder) => {
          const images = FOLDER_IMAGES[folder.kind];
          return (
            <div
              key={folder.delay}
              className="absolute motion-safe:group-data-ready:animate-login-fold"
              style={toLoginIntroStyle(folder, LOGIN_INTRO_HOUSE_FIT)}
            >
              <Image
                src={images.back}
                alt=""
                fill
                unoptimized
                loading="eager"
              />
              <div
                className="absolute inset-0"
                style={{ clipPath: LOGIN_INTRO_CARD_CLIP }}
              >
                <Image
                  src={images.card}
                  alt=""
                  fill
                  unoptimized
                  loading="eager"
                  className="motion-safe:group-data-ready:animate-login-card"
                  style={{ animationDelay: `${folder.cardDelay}s` }}
                />
              </div>
              <Image
                src={images.front}
                alt=""
                fill
                unoptimized
                loading="eager"
              />
            </div>
          );
        })}

        {LOGIN_INTRO_SHELVES.map((part) => (
          <div
            key={part.delay}
            className="absolute motion-safe:group-data-ready:animate-login-shelf"
            style={toLoginIntroStyle(part, LOGIN_INTRO_HOUSE_FIT)}
          >
            <Image src={shelf} alt="" fill unoptimized loading="eager" />
          </div>
        ))}
        <h1
          className="absolute motion-safe:group-data-ready:animate-login-logo"
          style={toLoginIntroStyle(LOGIN_INTRO_LOGO, LOGIN_INTRO_LOGO_FIT)}
        >
          <Image src={logo} alt="CheckOut" fill unoptimized loading="eager" />
        </h1>
      </div>
    </div>
  );
}
