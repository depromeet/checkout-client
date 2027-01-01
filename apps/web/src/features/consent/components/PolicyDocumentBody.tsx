/**
 * 약관 · 동의 전문 본문 — 시안 `COMMON-03 / 외부 AI 처리 동의 전문`(2869:41328) · `COMMON-04 / 서비스 이용약관`(2869:41418) · `개인정보 처리방침`(2869:41450) 의 공통 모양.
 * 위 8 · 좌우 20 · 아래 64 · 칸 사이 24. 글은 모두 `Body 1 Reading/Regular` `gray/700`, 칸 제목만 굵게(`gray/800`) 바로 아래 본문이 붙는다. 표는 앞 덩어리와, 표 다음 문단은 표와 8 띄운다(시안 칸 간격 8).
 * 동의 전문은 머리 문단 바로 아래 한 줄(동의한 날)을 본문과 같은 글자로 잇는다. 처리방침은 머리 문단에 시행일 · 서문을 두고(4383:8650), 약관은 머리 문단 없이 둘 다 맨 아래 "부칙" 줄로 시행일을 알린다.
 * ⚠️ 임시: 번호 · 점 목록 들여쓰기는 시안 사진에서 잰 값(번호 칸 24). 칸 제목 굵기는 시안 16 Bold(700) 인데 토큰 `Body 1 Reading/Bold` 가 600 이다.
 */
import type { ReactNode } from 'react';

import { PolicyTable } from '@/features/consent/components/PolicyTable';
import type { PolicyBlock, PolicyDocument } from '@/features/consent/documents';

interface PolicyDocumentBodyProps {
  /** 머리 문단 아래 한 줄 — 동의 전문의 동의한 날. 없으면 null */
  meta: ReactNode;
  document: PolicyDocument;
  /** 본문 맨 아래 — 처리방침의 이전 처리방침 줄. 없으면 null */
  footer: ReactNode;
}

function renderBlock(block: PolicyBlock, index: number) {
  switch (block.kind) {
    case 'paragraph':
      return (
        <p key={index} className="whitespace-pre-line [table+&]:mt-8">
          {block.text}
        </p>
      );
    case 'numbered':
      return (
        <ol key={index} className="list-decimal pl-24">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case 'bulleted':
      return (
        <ul key={index} className="list-disc pl-24">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case 'table':
      return (
        <PolicyTable
          key={index}
          columns={block.columns}
          fixedColumnWidths={block.fixedColumnWidths}
          rows={block.rows}
          className="mt-8"
        />
      );
  }
}

export function PolicyDocumentBody({
  meta,
  document,
  footer,
}: PolicyDocumentBodyProps) {
  return (
    <div className="flex flex-col gap-24 px-20 pt-8 pb-64 typo-body-1-reading-regular text-gray-700">
      {document.intro === null ? null : (
        <div>
          <p className="whitespace-pre-line">{document.intro}</p>
          {/* 문단이 아닌 칸 — 동의 전문은 여기에 조회 경계(실패 문구 · 버튼)가 들어온다 */}
          <div>{meta}</div>
        </div>
      )}
      {document.sections.map((section) => (
        <section key={section.title}>
          <h2 className="typo-body-1-reading-bold text-gray-800">
            {section.title}
          </h2>
          {section.blocks.map(renderBlock)}
        </section>
      ))}
      {document.closing.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {document.addendum === null ? null : (
        <p>
          <span className="typo-body-1-reading-bold text-gray-800">부칙</span>{' '}
          {document.addendum}
        </p>
      )}
      {footer}
    </div>
  );
}
