import { PreviewSection } from '@/styles/tokens/preview/PreviewSection';
import type { DesignSystemPreviewData } from '@/styles/tokens/preview/utils';

interface ColorSectionProps {
  /** 원색(Color) 칸과 Brand 칸이 같은 모양을 쓴다 */
  id: string;
  title: string;
  colors: DesignSystemPreviewData['colors'];
}

export function ColorSection({ id, title, colors }: ColorSectionProps) {
  return (
    <PreviewSection id={id} title={title}>
      <ul className="grid grid-cols-2 gap-12 md:grid-cols-4 xl:grid-cols-8">
        {colors.map((color) => (
          <li key={color.name} className="flex flex-col gap-8">
            {/* 토큰 값을 그대로 그리는 화면이라 클래스 대신 변수를 읽는다 — 이름이 데이터에서 오면 Tailwind 가 클래스를 만들지 못한다 */}
            <div
              className="h-dimension-48 rounded-8 border border-gray-150"
              style={{ backgroundColor: `var(${color.cssVar})` }}
            />
            <p className="typo-label-1-normal-bold">{color.name}</p>
            <p className="typo-caption-1-regular text-gray-500">
              {color.value}
            </p>
          </li>
        ))}
      </ul>
    </PreviewSection>
  );
}
