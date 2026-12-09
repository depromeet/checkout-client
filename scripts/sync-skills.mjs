// 스킬 복사본 맞추기 — 정본 .agents/skills(Codex 가 읽음)를 .claude/skills(Claude 가 읽음)로 복사한다.
// 링크를 쓰지 않는 이유: Windows 기본 설정(core.symlinks=false)에서는 링크가 경로 글자만 든 파일로
// 받아져 Claude 가 스킬을 못 찾고, 링크를 켜려면 개발자 모드가 필요하다(PR #4 리뷰).
//
//   node scripts/sync-skills.mjs          복사본을 정본과 똑같이 만든다 (pnpm sync:skills)
//   node scripts/sync-skills.mjs --check  다르면 다른 파일을 적고 실패한다
//
// 커밋 훅이 .agents/skills 가 바뀐 커밋에서 자동으로 돌리고, 시험(pnpm test:hooks)이 어긋남을 막는다.
// 복사본은 고치지 않는다 — 다음 동기화 때 정본으로 덮인다.

import { cpSync, existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = path.join(import.meta.dirname, '..');
export const SOURCE = path.join(ROOT, '.agents/skills');
export const COPY = path.join(ROOT, '.claude/skills');

/** 폴더 아래 모든 파일의 상대 경로 (없는 폴더면 빈 목록) */
function files(dir, base = dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const abs = path.join(dir, entry.name);
    return entry.isDirectory()
      ? files(abs, base)
      : [path.relative(base, abs).split(path.sep).join('/')];
  });
}

/** 두 폴더에서 한쪽에만 있거나 내용이 다른 파일 */
export function diffDirs(source, copy) {
  const a = new Set(files(source));
  const b = new Set(files(copy));
  const out = [];
  for (const f of a) {
    if (!b.has(f)) out.push(`복사본에 없음: ${f}`);
    else if (
      !readFileSync(path.join(source, f)).equals(
        readFileSync(path.join(copy, f)),
      )
    )
      out.push(`내용 다름: ${f}`);
  }
  for (const f of b) if (!a.has(f)) out.push(`정본에 없음: ${f}`);
  return out.sort();
}

export function sync(source = SOURCE, copy = COPY) {
  rmSync(copy, { recursive: true, force: true });
  cpSync(source, copy, { recursive: true });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  if (process.argv.includes('--check')) {
    const diff = diffDirs(SOURCE, COPY);
    if (diff.length > 0) {
      console.error(
        `.claude/skills 가 .agents/skills 와 다릅니다 — pnpm sync:skills 를 돌리세요.\n${diff.join('\n')}`,
      );
      process.exit(1);
    }
  } else {
    sync();
    console.log('스킬 복사본을 맞췄다: .agents/skills → .claude/skills');
  }
}
