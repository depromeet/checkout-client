import { PreviewSection } from '@/styles/tokens/preview/PreviewSection';
import type { DesignSystemPreviewData } from '@/styles/tokens/preview/utils';

/** 견본 글 — Figma 문서 프레임 "Typography" 가 쓰는 글 그대로 */
const SAMPLE_TEXT = '다람쥐 헌 쳇바퀴에 타고파 0123';

interface TypographySectionProps {
  typography: DesignSystemPreviewData['typography'];
}

export function TypographySection({ typography }: TypographySectionProps) {
  return (
    <PreviewSection id="typography" title="Typography">
      <ul className="flex flex-col">
        {typography.map((style) => (
          <li
            key={style.name}
            className="grid gap-8 border-b border-gray-100 py-12 md:grid-cols-3"
          >
            <div>
              <p className="typo-label-1-normal-bold">{style.name}</p>
              <p className="typo-caption-1-regular text-gray-500">
                {style.className} · {style.values.fontSize} /{' '}
                {style.values.lineHeight} · {style.values.letterSpacing} ·{' '}
                {style.values.fontWeight}
              </p>
            </div>
            {/* 글자 스타일 클래스는 이름이 데이터에서 와 Tailwind 가 만들지 못하므로 같은 값을 직접 건다 */}
            <p className="md:col-span-2" style={style.values}>
              {SAMPLE_TEXT}
            </p>
          </li>
        ))}
      </ul>
    </PreviewSection>
  );
}
