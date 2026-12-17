---
name: pr-dev
description: 작업 브랜치를 dev 로 PR 올린다. 이슈 확인 → 브랜치 확인 → 커밋 → dev 에 맞추기 → 검사 → 푸시 → PR 템플릿 채워 올리기까지 한다. "PR 올려", "pr 만들어", "푸시하고 PR", "pr-dev" 같은 기능·수정 PR 요청에 쓴다. 배포 PR(dev → main)은 pr-main.
---

# dev 로 PR 올리기

푸시·PR 은 사람이 시킬 때만 한다.

0. **이슈** — 이번 작업의 이슈 번호를 확인한다. 없으면 `issue` 스킬로 먼저 만든다. 이슈 없이 `dev` 로 PR 을 만들지 않는다(CI 의 PR 검사가 막는다).
1. **브랜치** — `dev` · `main` 위에 있으면 작업 브랜치를 새로 만들어 옮긴 뒤 이어 간다. 이름은 `<type>/<영어-소문자-하이픈>` (`scripts/check-branch-name.sh`).
2. **커밋** — 커밋 안 된 이번 작업이 있으면 `commit` 스킬로.
3. **dev 에 맞추기** — `rebase-dev` 스킬. 충돌을 못 풀면 멈추고 보고한다.
4. **검사** — `pnpm lint && pnpm typecheck && pnpm test`. `scripts/` 를 고쳤으면 `pnpm test:hooks` 도. 실패하면 고치고 2번으로.
5. **푸시** — 처음이면 `git push -u origin <브랜치>`, rebase 했으면 `git push --force-with-lease`.
   - `--force-with-lease` 가 거부되면(`stale info` · `rejected`) 다시 밀지 않는다. 원격에 내가 모르는 커밋이 있다는 뜻이다. `git fetch origin` 뒤 `git log --oneline HEAD..origin/<브랜치>` 로 원격에만 있는 커밋을 보고하고 멈춘다 — 덮을지 가져올지는 사람이 정한다.
6. **PR** — `.github/pull_request_template.md` 를 읽고 칸을 채운다.
   ```bash
   gh pr create --base <대상> --title "<커밋 규칙대로>" --body-file <채운 본문> --label <type>
   ```
   - 대상은 `dev`. 아직 병합 안 된 다른 PR 위에 쌓은 브랜치만 그 앞 브랜치를 대상으로 하고, 본문 "선행 PR" 칸을 채운다(앞 PR 이 병합되면 `rebase-dev` 가 대상을 `dev` 로 바꾼다).
     쌓은 PR 은 **Draft 로 올린다**(`--draft`) — 대상이 기능 브랜치라 `dev` 룰셋이 걸리지 않아, Draft 가 아니면 앞 PR 보다 먼저 병합될 수 있다. 대상을 처음부터 `dev` 로 두지 않는다(먼저 병합되면 리뷰 안 끝난 앞 PR 코드까지 들어간다).
   - 제목은 병합 커밋 제목이 된다 — `<type>(<scope>): <한글 내용>`. 라벨은 type 과 같게 — 레포 라벨은 `feat` · `fix` · `refactor` · `style` · `docs` · `chore` · `test` 이고, 그 밖의 type(`ci` · `build` · `perf` · `revert`)은 `chore` 로 단다(`gh label list`).
   - "확인 방법"은 리뷰어가 그대로 따라 할 명령·경로로 — 병합 뒤 `verify-dev` 가 이 칸을 그대로 하나씩 확인한다. PR 을 열면 Vercel 이 미리보기 주소를 PR 에 단다 — 화면이 바뀌었으면 그 주소에서 볼 경로를 적는다.
   - "리뷰 포인트"에 기준(`C-xx`)에서 어긋난 채 남긴 것을 번호와 이유로 적는다.
   - "관련 이슈" 칸은 `close #이슈번호` — `dev` 에 병합되면 이슈가 저절로 닫힌다. 기능 PR 이면 같은 칸에 PRD 요구사항 ID 를 덧붙인다.
   - 화면이 바뀌었으면 스크린샷이 필요하다고 사람에게 알린다(에이전트가 올릴 수 없으면).
   - 템플릿에 없는 칸을 만들지 않는다. 빈 칸은 템플릿 주석대로 지운다.
   - **이미 열린 PR 에 커밋을 더 올렸으면** 새 PR 을 만들지 않고 제목 · 본문을 다시 쓴다. 이번 푸시분이 아니라 PR 전체 범위(`git log --oneline origin/<대상>..HEAD`)로 쓴다 — 제목이 병합 커밋 제목이 된다.
     ```bash
     gh pr edit <번호> --title "<전체 범위 제목>" --body-file <채운 본문>
     ```
7. **병합 가능한지** — PR 을 만들거나 고친 뒤 GitHub 이 계산한 상태를 본다.
   ```bash
   gh pr view <번호> --json mergeable,mergeStateStatus
   ```
   | `mergeable`   | 처리                                                                                                                         |
   | ------------- | ---------------------------------------------------------------------------------------------------------------------------- |
   | `UNKNOWN`     | GitHub 이 아직 계산 중이다. 잠시 뒤 다시 본다. 몇 번 봐도 그대로면 그 상태로 보고한다                                        |
   | `CONFLICTING` | `rebase-dev` 로 맞춘 뒤 4번(검사)부터 다시                                                                                   |
   | `MERGEABLE`   | `mergeStateStatus` 를 보고에 적는다 — `BLOCKED`(리뷰 · 필수 검사 대기) · `DRAFT`(쌓은 PR)는 정상, 그 밖의 값은 그대로 알린다 |
8. **보고** — PR 링크, 닫힐 이슈, 제목, 대상 브랜치, 병합 가능 상태, CI·Vercel 미리보기가 돌기 시작했는지, 사람이 할 일(스크린샷, 리뷰어 지정).
