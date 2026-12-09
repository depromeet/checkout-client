/**
 * 첫 진입 인사 뒤 바탕 — 시안 `Gradient BG`(3324:34530): 393×606 · 화면 위에 붙어 가운데 · 투명도 40%.
 * 옅은 분홍 세로 그라데이션 바탕 위에 방사형 방울 5개를 30px 흐리게 겹치고(투명도 65%), 둘 다 부드러운 원 모양 마스크로 자른다.
 * 값은 시안 원본(Figma) 그대로. 디자인 파트 모션 파일에 "배경 글로우는 모션 없음"이라 움직이지 않는다.
 * ⚠️ C-56 예외: 그라데이션 색 · 방울 자리 · 마스크 자리는 시안 그림 값이라 토큰이 없다 — 이 파일 안에만 둔다.
 */
import gradientMask from '@/features/chat/assets/gradient-mask.svg';

/** 방울 — 바깥 상자 기준 자리(inset %)와 가운데 색(RGB). 가장자리로 갈수록 시안의 단계 그대로 옅어진다 */
const BLOBS = [
  { name: 'pink-top', inset: '-3% -50% 13% 30%', rgb: '249,214,223' },
  { name: 'peach', inset: '15% 35% -5% -55%', rgb: '248,198,174' },
  { name: 'pink-bottom', inset: '40% -30% -24% 10%', rgb: '244,182,206' },
  { name: 'apricot', inset: '24% 17% -8% -27%', rgb: '251,179,156' },
  { name: 'coral', inset: '40% 19% -4% -9%', rgb: '251,151,134' },
] as const;

/** 시안 방사형 그라데이션의 단계 — [투명도, 위치 %] */
const FALLOFF = [
  [1, 0],
  [0.9, 15],
  [0.72, 30],
  [0.5, 45],
  [0.3, 60],
  [0.14, 75],
  [0.04, 90],
  [0, 100],
] as const;

const MASK_SIZE = '385.14px 395.92px';

function radialBlob(rgb: string) {
  const stops = FALLOFF.map(
    ([alpha, at]) => `rgba(${rgb},${alpha}) ${at}%`,
  ).join(', ');
  return `radial-gradient(closest-side, ${stops})`;
}

export function ChatGradientBg() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed top-0 left-1/2 h-[606px] w-[393px] -translate-x-1/2 overflow-clip opacity-40"
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(242,237,239,0) 12%, rgb(248,220,226) 60%, rgb(246,221,230) 100%), linear-gradient(90deg, rgb(242,237,239) 0%, rgb(242,237,239) 100%)',
          maskImage: `url("${gradientMask.src}")`,
          maskSize: MASK_SIZE,
          maskPosition: '3.93px 80.8px',
          maskRepeat: 'no-repeat',
        }}
      />
      <div
        className="absolute inset-[-22%_0_22%_0] opacity-65 blur-[30px]"
        style={{
          maskImage: `url("${gradientMask.src}")`,
          maskSize: MASK_SIZE,
          maskPosition: '3.93px 214.12px',
          maskRepeat: 'no-repeat',
        }}
      >
        {BLOBS.map((blob) => (
          <div
            key={blob.name}
            className="absolute"
            style={{ inset: blob.inset, backgroundImage: radialBlob(blob.rgb) }}
          />
        ))}
      </div>
    </div>
  );
}
