/**
 * 약관 · 동의 전문 본문 — 시안 `COMMON-03 / 외부 AI 처리 동의 전문`(2869:41328) · `COMMON-04 / 서비스 이용약관`(2869:41418) · `개인정보 처리방침`(2869:41450) 의 공통 모양.
 * 위 8 · 좌우 20 · 아래 64 · 칸 사이 24. 글은 모두 `Body 1 Reading/Regular` `gray/700`, 칸 제목만 굵게(`gray/800`) 바로 아래 본문이 붙는다.
 * 맨 위 머리 문단 바로 아래 한 줄(약관 · 처리방침은 시행일, 동의 전문은 동의한 날)도 본문과 같은 글자로 잇는다(동의 전문 시안).
 * 동의 전문 맨 아래 안내도 시안대로 바탕 없는 문단으로 둔다.
 * ⚠️ 임시: 번호 목록 들여쓰기는 시안 사진에서 잰 값(번호 칸 24). 칸 제목 굵기는 시안 16 Bold(700) 인데 토큰 `Body 1 Reading/Bold` 가 600 이다.
 */
import type { ReactNode } from 'react';

import type { PolicyDocument } from '@/features/consent/documents';

interface PolicyDocumentBodyProps {
  /** 머리 문단 아래 한 줄 — 약관 · 처리방침은 시행일, 동의 전문은 동의한 날 */
  meta: ReactNode;
  document: PolicyDocument;
}

export function PolicyDocumentBody({
  meta,
  document,
}: PolicyDocumentBodyProps) {
  return (
    <div className="flex flex-col gap-24 px-20 pt-8 pb-64 typo-body-1-reading-regular text-gray-700">
      <div>
        <p>{document.intro}</p>
        {/* 문단이 아닌 칸 — 동의 전문은 여기에 조회 경계(실패 문구 · 버튼)가 들어온다 */}
        <div>{meta}</div>
      </div>
      {document.sections.map((section) => (
        <section key={section.title}>
          <h2 className="typo-body-1-reading-bold text-gray-800">
            {section.title}
          </h2>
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
      {document.caution !== null && <p>{document.caution}</p>}
    </div>
  );
}
