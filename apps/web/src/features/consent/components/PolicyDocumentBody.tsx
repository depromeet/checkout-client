/**
 * 약관 · 동의 전문 본문 — 시안 세 문서의 공통 모양.
 * 위아래 8 · 좌우 20 · 칸 사이 24, 맨 위 회색 한 줄(`Label 1 Reading/Medium` inactive) + 머리 문단은 사이 12.
 * 칸 제목은 굵게, 본문 · 번호 목록은 `Body 1 Normal/Regular`. 동의 전문 맨 아래 안내 칸은 `Background/Neutral/Secondary`(#f7f7f8 = gray-0) · 모서리 12 · 위아래 12 · 좌우 16.
 * ⚠️ 임시: 번호 목록 들여쓰기는 시안 사진에서 잰 값(번호 칸 24).
 */
import type { ReactNode } from 'react';

import type { PolicyDocument } from '@/features/consent/documents';

interface PolicyDocumentBodyProps {
  /** 맨 위 회색 한 줄 — 약관 · 처리방침은 시행일, 동의 전문은 동의한 날 */
  meta: ReactNode;
  document: PolicyDocument;
}

export function PolicyDocumentBody({
  meta,
  document,
}: PolicyDocumentBodyProps) {
  return (
    <div className="flex flex-col gap-24 px-20 py-8 typo-body-1-normal-regular text-gray-900">
      <div className="flex flex-col gap-12">
        {/* 문단이 아닌 칸 — 동의 전문은 여기에 조회 경계(실패 문구 · 버튼)가 들어온다 */}
        <div className="typo-label-1-reading-medium text-foreground-inactive-primary">
          {meta}
        </div>
        <p>{document.intro}</p>
      </div>
      {document.sections.map((section) => (
        <section key={section.title}>
          <h2 className="typo-body-1-normal-bold">{section.title}</h2>
          {section.items.length > 0 && (
            <ol className="list-decimal pl-24">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          )}
          {section.body !== null && (
            <p className="whitespace-pre-line">{section.body}</p>
          )}
        </section>
      ))}
      {document.caution !== null && (
        <p className="rounded-12 bg-gray-0 px-16 py-12 typo-label-2-regular text-gray-700/61">
          {document.caution}
        </p>
      )}
    </div>
  );
}
