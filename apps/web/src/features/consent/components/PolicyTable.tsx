/**
 * 약관 본문의 표 — 시안 `Policy Table`(개인정보 처리방침 2 · 3 · 6 · 7 · 10).
 * 위 선 `gray/100`, 머리 줄은 `gray/0` 바탕 · 아래 선, 줄마다 아래 선. 칸은 위아래 10 · 좌우 8,
 * 머리 칸 `Label 1 Normal/Bold` · 칸 `Label 1 Normal/Regular`, 글은 모두 `gray/800`.
 * 열 폭은 시안 앞 칸들의 폭(px)을 시안 표 폭에 대한 비율로 쓰고, 마지막 칸은 남는 폭을 모두 쓴다(`table-fixed` + `<col>`).
 * 시안은 393 폭(표 353)만 그려, 고정 px 로 두면 좁은 폭(320, 표 280)에서 마지막 칸이 두 글자 폭이 됐다(#230). 비율이면 393 은 시안 그대로, 좁으면 모든 칸이 함께 준다.
 * 이메일 주소처럼 띄어쓰기 없는 긴 글이 열을 넓혀 화면 밖으로 밀지 않게 칸 안 어디서든 줄을 바꾼다(`wrap-anywhere`).
 */
import type { PolicyColumnWidth } from '@/features/consent/documents';
import { cn } from '@/lib/cn';

// 시안 `Policy Table`(2869:41450)의 표 폭 — 화면 393 에서 양옆 20 을 뺀 폭. 칸 폭(px)을 이 폭에 대한 비율로 바꾼다
const DESIGN_TABLE_WIDTH = 353;

/** 시안 칸 폭(px) → 표 폭에 대한 비율 */
function toColumnWidth(width: PolicyColumnWidth) {
  return `${(width / DESIGN_TABLE_WIDTH) * 100}%`;
}

interface PolicyTableProps {
  columns: readonly string[];
  /** 앞 칸들의 시안 폭(px) — 표 폭에 대한 비율로 쓴다. 마지막 칸은 남는 폭 */
  fixedColumnWidths: readonly PolicyColumnWidth[];
  rows: readonly (readonly string[])[];
  /** 자리 (C-60) */
  className: string;
}

export function PolicyTable({
  columns,
  fixedColumnWidths,
  rows,
  className,
}: PolicyTableProps) {
  return (
    <table
      className={cn(
        'w-full table-fixed border-t border-gray-100 text-left wrap-anywhere text-gray-800',
        className,
      )}
    >
      <colgroup>
        {columns.map((column, index) => (
          <col
            key={column}
            style={
              index < fixedColumnWidths.length
                ? { width: toColumnWidth(fixedColumnWidths[index]) }
                : undefined
            }
          />
        ))}
      </colgroup>
      <thead>
        <tr className="border-b border-gray-100 bg-gray-0">
          {columns.map((column) => (
            <th
              key={column}
              scope="col"
              className="px-8 py-10 align-top typo-label-1-normal-bold"
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.join('|')} className="border-b border-gray-100">
            {row.map((cell, index) => (
              <td
                // 같은 줄에 같은 글("왼쪽과 같음")이 여러 번 나와 자리로 구분한다 — 열 순서는 고정 데이터라 바뀌지 않는다
                key={index}
                className="px-8 py-10 align-top typo-label-1-normal-regular"
              >
                {cell}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
