'use client';

/**
 * 로그인 진입 모션 — 디자인 파트가 준 최종안. 집(지붕 · 몸체) → 선반 → 폴더 → 폴더 속 카드 → 로고 순서로 나타난다.
 * 이미지를 다 받은 뒤 한 번 재생하고, '동작 줄이기' 설정이면 모션 없이 완성 화면을 보인다.
 * 좌표 · 시간 · 이징은 `LoginIntro.module.css` 에 시안 숫자 그대로 있다.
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
import styles from '@/features/auth/components/LoginIntro.module.css';
import { cn } from '@/lib/cn';

interface Folder {
  position: string;
  back: StaticImageData;
  card: StaticImageData;
  front: StaticImageData;
}

const STRAIGHT = {
  back: folderStraightBack,
  card: folderStraightCard,
  front: folderStraightFront,
};
const TILT = {
  back: folderTiltBack,
  card: folderTiltCard,
  front: folderTiltFront,
};

// 시안 순서 — 왼쪽 위만 똑바른 폴더, 나머지 셋은 기운 폴더
const FOLDERS: Folder[] = [
  { position: styles.f1, ...STRAIGHT },
  { position: styles.f2, ...TILT },
  { position: styles.f3, ...TILT },
  { position: styles.f4, ...TILT },
];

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
  const [isReady, setIsReady] = useState(false);

  // 이미지를 다 받은 뒤 재생한다 — 받는 대로 하나씩 보이면 모션 순서가 깨진다
  useEffect(() => {
    const scene = sceneRef.current;
    if (scene === null) return;
    let isCancelled = false;
    const images = Array.from(scene.querySelectorAll('img'));
    void Promise.all(images.map(waitForImage)).then(() => {
      if (!isCancelled) setIsReady(true);
    });
    return () => {
      isCancelled = true;
    };
  }, []);

  return (
    <div
      ref={sceneRef}
      className={styles.scene}
      data-ready={isReady ? '' : undefined}
    >
      <div className={styles.gfx}>
        <div className={cn(styles.part, styles.body)}>
          <Image src={body} alt="" fill unoptimized loading="eager" />
        </div>
        <div className={cn(styles.part, styles.roof)}>
          <Image src={roof} alt="" fill unoptimized loading="eager" />
        </div>

        {FOLDERS.map((folder) => (
          <div
            key={folder.position}
            className={cn(styles.part, styles.fold, folder.position)}
          >
            <Image src={folder.back} alt="" fill unoptimized loading="eager" />
            <div className={styles.cardClip}>
              <Image
                src={folder.card}
                alt=""
                fill
                unoptimized
                loading="eager"
                className={styles.card}
              />
            </div>
            <Image src={folder.front} alt="" fill unoptimized loading="eager" />
          </div>
        ))}

        <div className={cn(styles.part, styles.s0)}>
          <Image src={shelf} alt="" fill unoptimized loading="eager" />
        </div>
        <div className={cn(styles.part, styles.s1)}>
          <Image src={shelf} alt="" fill unoptimized loading="eager" />
        </div>
        <h1 className={cn(styles.part, styles.logo)}>
          <Image src={logo} alt="CheckOut" fill unoptimized loading="eager" />
        </h1>
      </div>
    </div>
  );
}
