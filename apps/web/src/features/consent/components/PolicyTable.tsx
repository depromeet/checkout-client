/**
 * 약관 본문의 표 — 시안 `Policy Table`(개인정보 처리방침 2 · 3 · 6 · 7 · 10).
 * 위 선 `gray/100`, 머리 줄은 `gray/0` 바탕 · 아래 선, 줄마다 아래 선. 칸은 위아래 10 · 좌우 8,
 * 머리 칸 `Label 1 Normal/Bold` · 칸 `Label 1 Normal/Regular`, 글은 모두 `gray/800`.
 * 열 폭은 시안대로 앞 칸들은 표마다 고정 폭, 마지막 칸은 남는 폭을 모두 쓴다(`table-fixed` + `<col>`).
 * 이메일 주소처럼 띄어쓰기 없는 긴 글이 열을 넓혀 화면 밖으로 밀지 않게 칸 안 어디서든 줄을 바꾼다(`wrap-anywhere`).
 */
import type { PolicyColumnWidth } from '@/features/consent/documents';
import { cn } from '@/lib/cn';

// ⚠️ C-56 예외: 시안 `Policy Table` 칸 폭(2869:41450 표 다섯 개의 머리 칸)은 변수가 붙어 있지 않고, 64 말고는 같은 크기 토큰이 없어 시안 값 그대로 쓴다 — 토큰이 생기면 바꾼다
const COLUMN_WIDTH_CLASS: Record<PolicyColumnWidth, string> = {
  64: 'w-dimension-64',
  76: 'w-[76px]',
  90: 'w-[90px]',
  91: 'w-[91px]',
  96: 'w-[96px]',
  103: 'w-[103px]',
  128: 'w-[128px]',
};

interface PolicyTableProps {
  columns: readonly string[];
  /** 앞 칸들의 시안 고정 폭 — 마지막 칸은 남는 폭 */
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
            className={
              index < fixedColumnWidths.length
                ? COLUMN_WIDTH_CLASS[fixedColumnWidths[index]]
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
