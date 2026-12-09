import { ColorSection } from '@/styles/tokens/preview/ColorSection';
import { ComponentSection } from '@/styles/tokens/preview/ComponentSection';
import { ScaleSection } from '@/styles/tokens/preview/ScaleSection';
import { ShadowSection } from '@/styles/tokens/preview/ShadowSection';
import { StatusSection } from '@/styles/tokens/preview/StatusSection';
import { TypographySection } from '@/styles/tokens/preview/TypographySection';
import type { DesignSystemPreviewData } from '@/styles/tokens/preview/utils';

interface TokensPreviewProps {
  preview: DesignSystemPreviewData;
}

/** Figma 토큰이 웹에서 어떻게 그려지는지 한 화면에 — 값은 전부 figma-tokens.json 에서 온다. Storybook 토큰 페이지 */
export function TokensPreview({ preview }: TokensPreviewProps) {
  return (
    <main className="flex flex-col gap-48 px-20 py-40">
      <header className="flex flex-col gap-4">
        <h1 className="typo-title-1-bold">{preview.title}</h1>
        <p className="typo-caption-1-regular text-gray-500">
          {preview.exportedAt}
        </p>
      </header>
      <ColorSection id="colors" title="Colors" colors={preview.colors} />
      <ColorSection id="brand" title="Brand" colors={preview.brandColors} />
      <StatusSection modes={preview.statusModes} statuses={preview.statuses} />
      <TypographySection typography={preview.typography} />
      <ScaleSection scales={preview.scales} />
      <ShadowSection shadows={preview.shadows} />
      <ComponentSection
        modes={preview.componentModes}
        tokens={preview.componentTokens}
        glasses={preview.glasses}
      />
    </main>
  );
}
