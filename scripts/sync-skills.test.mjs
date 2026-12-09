// 잡으려는 실패: 스킬 정본만 고치고 복사본을 안 맞춰 Claude 와 Codex 가 다른 스킬을 읽는 것,
// 또는 복사본이 다시 링크로 바뀌어 Windows 에서 스킬을 못 찾는 것
import assert from 'node:assert/strict';
import { lstatSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { COPY, diffDirs, SOURCE, sync } from './sync-skills.mjs';

test('레포의 .claude/skills 는 .agents/skills 와 같다', () => {
  assert.deepEqual(diffDirs(SOURCE, COPY), []);
});

test('.claude/skills 는 링크가 아니라 폴더다 (Windows 기본 설정에서도 받아진다)', () => {
  assert.equal(lstatSync(COPY).isSymbolicLink(), false);
  assert.equal(lstatSync(COPY).isDirectory(), true);
});

test('없는 파일 · 다른 내용 · 남은 파일을 모두 찾고, 동기화하면 같아진다', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'skills-'));
  const source = path.join(dir, 'source');
  const copy = path.join(dir, 'copy');
  mkdirSync(path.join(source, 'a'), { recursive: true });
  mkdirSync(path.join(copy, 'a'), { recursive: true });
  writeFileSync(path.join(source, 'a/SKILL.md'), '새 내용');
  writeFileSync(path.join(copy, 'a/SKILL.md'), '옛 내용');
  writeFileSync(path.join(source, 'b.md'), 'b');
  writeFileSync(path.join(copy, 'gone.md'), 'x');

  assert.deepEqual(diffDirs(source, copy), [
    '내용 다름: a/SKILL.md',
    '복사본에 없음: b.md',
    '정본에 없음: gone.md',
  ]);
  sync(source, copy);
  assert.deepEqual(diffDirs(source, copy), []);
});
