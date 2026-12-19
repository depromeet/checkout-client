---
name: rebase-dev
description: 브랜치를 최신 dev 위로 올린다. 앞 PR 이 Squash 병합된 뒤 쌓인 브랜치를 옮기는 것도 포함한다. "dev 에 맞춰", "rebase 해", "앞 PR 병합됐어", "rebase-dev" 같은 요청에 쓴다.
---

# dev 에 맞추기

이 레포는 `dev` 와 맞출 때 merge 가 아니라 rebase 한다. `dev` 는 Squash 병합이다.

1. 커밋 안 된 변경이 있으면 rebase 하지 않고 보고한다(커밋할지 미룰지는 사람이 정한다). 임의로 stash 하지 않는다.
   **진행 중인 rebase 가 이미 있으면** 새로 시작하지 않고 그 상태(`git status`)를 보고한다. 워크트리에서는 `.git` 이 폴더가 아니라 파일이라 `.git/rebase-merge` 로 찾지 못한다 — 아래처럼 본다.
   ```bash
   test -d "$(git rev-parse --git-path rebase-merge)" -o -d "$(git rev-parse --git-path rebase-apply)" && echo "rebase 진행 중"
   ```
2. `git fetch origin`. 그다음 뒤처진 커밋 수(`git rev-list --count HEAD..origin/dev`)를 보고 **기준 SHA 를 적어 둔다** — `git merge-base HEAD origin/dev` 가 찍은 SHA 를 메모에 남기고, 7번 브리핑에 그 값을 직접 넣는다. 셸 변수(`BASE=$(…)`)는 다음 명령에서 사라져, 비어 있는 채로 `git log ..origin/dev` 가 돌면 "들어온 변경 없음"이라는 틀린 브리핑이 나온다.
3. 경우를 가른다.
   - **보통** — `git rebase origin/dev`
   - **앞 PR 이 Squash 병합됨** (이 브랜치가 앞 PR 브랜치 위에 쌓여 있었음) — 앞 PR 의 커밋들이 `dev` 에 한 커밋으로 들어가 그대로 rebase 하면 같은 변경이 충돌한다.
     ```bash
     git rebase --onto origin/dev <앞 브랜치의 마지막 커밋> <이 브랜치>
     ```
     앞 브랜치의 마지막 커밋은 `git log --oneline origin/<앞 브랜치>` 또는 앞 PR 페이지의 마지막 커밋이다.
4. 충돌이 나면 파일마다 양쪽 의도를 읽고 푼다. 의도가 갈려 하나를 골라야 하면 `git rebase --abort` 로 되돌리고, 갈린 곳과 두 선택지를 보고한다.
   - **rebase 중에는 ours/theirs 가 뒤집힌다.** `--ours` 는 올라탈 쪽(`origin/dev`), `--theirs` 는 지금 옮기는 내 커밋이다. "dev 쪽을 받는다" = `git checkout --ours <파일>`.
   - **`pnpm-lock.yaml` 충돌은 손으로 풀지 않는다.** dev 쪽을 받고(`git checkout --ours pnpm-lock.yaml`) 그 자리에서 `pnpm install` 로 다시 만든 뒤 `git add pnpm-lock.yaml` → `GIT_EDITOR=true git rebase --continue`. 설치가 실패하면(`minimumReleaseAge` 등) `git rebase --abort` 하고 보고한다.
5. `pnpm install` (lockfile 이 바뀌었으면) → `pnpm lint && pnpm typecheck`.
6. 이미 푸시한 브랜치면 `git push --force-with-lease`. `--force` 는 쓰지 않는다(훅이 막는다). 푸시는 사람이 시킬 때.
   **앞 PR 이 병합돼 `--onto` 로 옮긴 경우에만** PR 대상을 `dev` 로 바꾸고 Draft 를 푼다: `gh pr edit <번호> --base dev` → `gh pr ready <번호>`(Claude 리뷰가 이때 돈다). 앞 PR 이 아직 열려 있으면 대상 · Draft 는 그대로 둔다(바꾸면 앞 PR 의 변경까지 이 PR 에 보인다).
7. 보고 — 새로 들어온 `dev` 변경을 짧게 브리핑한다(이 작업과 겹치는 것 먼저), 푼 충돌, 검사 결과.
   들어온 변경은 2번에서 적어 둔 기준 SHA 를 직접 넣어 본다 — `git log --oneline <기준 SHA>..origin/dev`. 2번에서 뒤처진 커밋이 있었는데 이 목록이 비면 기준 SHA 가 잘못 들어간 것이니 그대로 보고하지 않는다.
