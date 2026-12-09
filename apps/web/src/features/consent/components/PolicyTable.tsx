/**
 * 약관 본문의 표 — 시안 `Policy Table`(개인정보 처리방침 2 · 3 · 6 · 7 · 10).
 * 위 선 `gray/100`, 머리 줄은 `gray/0` 바탕 · 아래 선, 줄마다 아래 선. 칸은 위아래 10 · 좌우 8,
 * 머리 칸 `Label 1 Normal/Bold` · 칸 `Label 1 Normal/Regular`, 글은 모두 `gray/800`.
 * 열 폭은 시안이 표마다 고정 값을 주지만 같은 크기 토큰이 없어 글 길이대로 브라우저가 나눈다.
 * 이메일 주소처럼 띄어쓰기 없는 긴 글이 열을 넓혀 화면 밖으로 밀지 않게 칸 안 어디서든 줄을 바꾼다(`wrap-anywhere`).
 */
import { cn } from '@/lib/cn';

interface PolicyTableProps {
  columns: readonly string[];
  rows: readonly (readonly string[])[];
  /** 자리 (C-60) */
  className: string;
}

export function PolicyTable({ columns, rows, className }: PolicyTableProps) {
  return (
    <table
      className={cn(
        'w-full border-t border-gray-100 text-left wrap-anywhere text-gray-800',
        className,
      )}
    >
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
