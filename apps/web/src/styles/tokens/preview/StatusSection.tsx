import { PreviewSection } from '@/styles/tokens/preview/PreviewSection';
import type { DesignSystemPreviewData } from '@/styles/tokens/preview/utils';

type Status = DesignSystemPreviewData['statuses'][number];

interface StatusSectionProps {
  modes: DesignSystemPreviewData['statusModes'];
  statuses: DesignSystemPreviewData['statuses'];
}

/** 의미 색 — 모드(Light · Dark)마다 나란히. 좁은 화면에선 표만 가로로 넘긴다 */
export function StatusSection({ modes, statuses }: StatusSectionProps) {
  return (
    <PreviewSection id="status" title="Status">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left typo-label-1-normal-regular">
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
          <tbody>
            {statuses.map((status) => (
              <StatusRow key={status.name} modes={modes} status={status} />
            ))}
          </tbody>
        </table>
      </div>
    </PreviewSection>
  );
}

interface StatusRowProps {
  modes: string[];
  status: Status;
}

/** Dark 칸은 `data-theme` 을 걸어 tokens.css 의 Dark 값을 읽는다 */
function StatusRow({ modes, status }: StatusRowProps) {
  return (
    <tr className="border-b border-gray-100">
      <th scope="row" className="py-8 pr-16">
        <p className="typo-label-1-normal-bold">{status.name}</p>
        <p className="typo-caption-1-regular text-gray-500">
          {status.className}
        </p>
      </th>
      {modes.map((mode, index) => (
        <td key={mode} className="py-8 pr-16">
          <div
            data-theme={mode.toLowerCase()}
            className="flex items-center gap-8"
          >
            <span
              className="size-dimension-24 shrink-0 rounded-4 border border-gray-150"
              style={{ backgroundColor: `var(${status.cssVar})` }}
            />
            <span className="typo-caption-1-regular text-gray-500">
              {status.values[index]}
            </span>
          </div>
        </td>
      ))}
    </tr>
  );
}
