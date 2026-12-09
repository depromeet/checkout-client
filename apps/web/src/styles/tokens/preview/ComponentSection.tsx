import { cn } from '@/lib/cn';
import { PreviewSection } from '@/styles/tokens/preview/PreviewSection';
import type { DesignSystemPreviewData } from '@/styles/tokens/preview/utils';
import { ON_BRAND_MODE } from '@/styles/tokens/token-names';

type ComponentToken = DesignSystemPreviewData['componentTokens'][number];

interface ComponentSectionProps {
  modes: DesignSystemPreviewData['componentModes'];
  tokens: ComponentToken[];
  glasses: DesignSystemPreviewData['glasses'];
}

/** 컴포넌트 토큰 — 모드(Default · On Brand)마다 나란히. 좁은 화면에선 표만 가로로 넘긴다 */
export function ComponentSection({
  modes,
  tokens,
  glasses,
}: ComponentSectionProps) {
  return (
    <PreviewSection id="component" title="Component">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left typo-label-1-normal-regular">
          <ModeHeader modes={modes} />
          <tbody>
            {tokens.map((token) => (
              <ComponentRow key={token.name} modes={modes} token={token} />
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col gap-8">
        {glasses.map((glass) => (
          <li key={glass.name} className="flex flex-col gap-4">
            <p className="typo-label-1-normal-bold">{glass.name}</p>
            {glass.declarations.map((declaration) => (
              <p
                key={declaration}
                className="typo-caption-1-regular text-gray-500"
              >
                {declaration}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </PreviewSection>
  );
}

/** 모드 이름 머리 줄 — On Brand 칸은 `data-tone` 을 걸어 tokens.css 의 On Brand 값을 읽는다 */
function ModeHeader({ modes }: { modes: string[] }) {
  return (
    <thead>
      <tr className="border-b border-gray-150">
        <td />
        {modes.map((mode) => (
          <th key={mode} className="py-8">
            {mode}
          </th>
        ))}
      </tr>
    </thead>
  );
}

interface ComponentRowProps {
  modes: string[];
  token: ComponentToken;
}

function ComponentRow({ modes, token }: ComponentRowProps) {
  return (
    <tr className="border-b border-gray-100">
      <th scope="row" className="py-8 pr-16">
        <p className="typo-label-1-normal-bold">{token.name}</p>
        <p className="typo-caption-1-regular text-gray-500">{token.cssVar}</p>
      </th>
      {modes.map((mode, index) => {
        const isOnBrand = mode === ON_BRAND_MODE;
        return (
          <td key={mode} className="py-8 pr-16">
            <div
              data-tone={isOnBrand ? 'on-brand' : undefined}
              className={cn(
                'flex items-center gap-8 p-4',
                isOnBrand
                  ? 'rounded-4 bg-primary-500 text-white'
                  : 'text-gray-500',
              )}
            >
              {token.isColor && (
                // 토큰 값을 그대로 그리는 화면이라 클래스 대신 변수를 읽는다 — 이름이 데이터에서 오면 Tailwind 가 클래스를 만들지 못한다
                <span
                  className="size-dimension-24 shrink-0 rounded-4 border border-gray-150"
                  style={{ backgroundColor: `var(${token.cssVar})` }}
                />
              )}
              <span className="typo-caption-1-regular">
                {token.values[index]}
              </span>
            </div>
          </td>
        );
      })}
    </tr>
  );
}
