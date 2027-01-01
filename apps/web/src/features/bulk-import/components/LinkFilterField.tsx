/** 고르기 화면의 필터 한 묶음 — 이름과 그 아래 고르는 것 (시안 4865:30229, 이름 ↔ 내용 8) */
import { type ReactNode, useId } from 'react';

interface LinkFilterFieldProps {
  label: string;
  children: ReactNode;
}

export function LinkFilterField({ label, children }: LinkFilterFieldProps) {
  const labelId = useId();
  return (
    <section aria-labelledby={labelId} className="flex flex-col gap-8">
      <h3 id={labelId} className="typo-body-2-normal-medium text-gray-500">
        {label}
      </h3>
      {children}
    </section>
  );
}
