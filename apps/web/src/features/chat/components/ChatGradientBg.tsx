/**
 * 첫 진입 뒤 바탕 — 시안 `Gradient BG`, 화면 위에 붙어 가운데.
 * - 인사(`greeting`, 3324:34530): 393×606 · 투명도 40%
 * - 저장물 0개(`noSavedItems`, 3012:60229): 393×707 — 같은 그림을 세로로만 707/606 배 늘린 것(마스크 385×396 → 385×462,
 *   방울 472×545 → 472×636). 투명도는 md 에 없어 두 시안 사진의 번짐 세기를 쟀다 — 여러 세로줄에서 0개 쪽이 2.0배라 80%.
 * 옅은 분홍 세로 그라데이션 바탕 위에 방사형 방울 5개를 30px 흐리게 겹치고(투명도 65%), 둘 다 부드러운 원 모양 마스크로 자른다.
 * 값은 시안 원본(Figma) 그대로. 디자인 파트 모션 파일에 "배경 글로우는 모션 없음"이라 움직이지 않는다.
 * ⚠️ C-56 예외: 그라데이션 색 · 방울 자리 · 마스크 자리는 시안 그림 값이라 토큰이 없다 — 이 파일 안에만 둔다.
 */
import gradientMask from '@/features/chat/assets/gradient-mask.svg';
import { cn } from '@/lib/cn';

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

type ChatGradientBgVariant = 'greeting' | 'noSavedItems';

/** 화면마다 다른 것 — 상자 높이 · 투명도와, 높이에 맞춰 세로로 늘어나는 마스크 크기 · 자리 */
interface VariantStyle {
  className: string;
  maskSize: string;
  baseMaskAt: string;
  blobMaskAt: string;
}

const VARIANT_STYLE: Record<ChatGradientBgVariant, VariantStyle> = {
  greeting: {
    className: 'h-[606px] opacity-40',
    maskSize: '385.14px 395.92px',
    baseMaskAt: '3.93px 80.8px',
    blobMaskAt: '3.93px 214.12px',
  },
  // 인사 값 × 707/606
  noSavedItems: {
    className: 'h-[707px] opacity-80',
    maskSize: '385.14px 461.9px',
    baseMaskAt: '3.93px 94.27px',
    blobMaskAt: '3.93px 249.81px',
  },
};

interface ChatGradientBgProps {
  variant: ChatGradientBgVariant;
}

function radialBlob(rgb: string) {
  const stops = FALLOFF.map(
    ([alpha, at]) => `rgba(${rgb},${alpha}) ${at}%`,
  ).join(', ');
  return `radial-gradient(closest-side, ${stops})`;
}

export function ChatGradientBg({ variant }: ChatGradientBgProps) {
  const style = VARIANT_STYLE[variant];
  return (
    <div
      aria-hidden
      className={cn(
        'pointer-events-none fixed top-0 left-1/2 w-[393px] -translate-x-1/2 overflow-clip',
        style.className,
      )}
    >
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(180deg, rgba(242,237,239,0) 12%, rgb(248,220,226) 60%, rgb(246,221,230) 100%), linear-gradient(90deg, rgb(242,237,239) 0%, rgb(242,237,239) 100%)',
          maskImage: `url("${gradientMask.src}")`,
          maskSize: style.maskSize,
          maskPosition: style.baseMaskAt,
          maskRepeat: 'no-repeat',
        }}
      />
      <div
        className="absolute inset-[-22%_0_22%_0] opacity-65 blur-[30px]"
        style={{
          maskImage: `url("${gradientMask.src}")`,
          maskSize: style.maskSize,
          maskPosition: style.blobMaskAt,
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
