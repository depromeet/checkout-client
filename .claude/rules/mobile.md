---
paths:
  - 'apps/mobile/**'
---

# 앱 (apps/mobile)

`docs/code-standards-mobile.md`(앱 장부, `M-xx`)에서 한 줄씩 뽑은 색인이다. **이유와 예시는 장부의 그 번호에 있다** — 판단이 애매하면 장부를 연다.
웹과 같은 기준은 웹 장부 번호(`C-xx`)로 걸린다 — 어느 C 번호가 앱에 걸리고 어떻게 바꿔 읽는지는 앱 장부 "웹 장부 번호 적용표"에 있다.
옆 파일의 모양을 따르되, 옆 파일이 아래 기준과 다르면 기준을 따른다.

## 만질 파일 → 장부 번호

| 만질 파일                                                    | 장부 번호                                                           |
| ------------------------------------------------------------ | ------------------------------------------------------------------- |
| 새 화면을 RN 으로 그리려 할 때                               | M-01                                                                |
| 모든 `.ts` · `.tsx` (`src/`)                                 | M-02 · M-03 · 적용표의 C 번호                                       |
| `app.json` · `app.config.ts` · `plugins/` · `modules/`       | M-04 · M-05 · M-06 · M-07                                           |
| `package.json` (의존성)                                      | M-07 · C-41                                                         |
| 웹뷰 · 브리지 (`features/shell/` · `packages/shared` 브리지) | M-08 · M-09 · C-53                                                  |
| 새 진입점 (`index.*.js` · 확장 · 백그라운드 처리)            | M-10                                                                |
| RN 화면 (`features/**/components/` 등)                       | M-11 · M-12 · M-13 · C-13 · C-18 · C-19 · C-20 · C-21 · C-55        |
| 시험 (`*.test.ts(x)`)                                        | M-14 · C-33 · C-34 · C-35 · C-44 · C-45 · C-46 · C-47 · C-48 · C-49 |
| 앱을 바꾼 PR                                                 | M-07 (네이티브 빌드 필요 칸) · M-15                                 |
| 새 네이티브 기능(푸시 · 딥링크 · 권한 등)                    | M-16                                                                |

## 앱이 맡는 것

- 화면은 웹에서 만든다. RN 으로 그리려면 결정 기록에 근거 · 결정 사유 · 필요 사유 · 두 벌 관리 · 다시 열 조건을 적고, 팀이 `확정` 한 뒤에 그 PR 을 병합한다 (M-01).

## 자리 · 이름

- 기능은 `src/features/<기능>/`(순수 함수는 `utils.ts` 하나, C-07), 기반은 `src/lib/`, 네이티브 소스는 `modules/<kebab-이름>/`, config plugin 은 `plugins/with-<무엇>.js`. 가져오기는 `@/` (M-02 · C-06 · C-09).
- 파일 이름은 컴포넌트 · 훅 파일도 kebab-case(`web-view-shell.tsx` 의 `WebViewShell`). `StyleSheet.create` 결과는 `styles` (적용표 C-38).
- 플랫폼 차이가 몇 줄이면 `Platform.OS`, 파일 대부분이 다르면 `.ios.ts` · `.android.ts` 짝. `require()` 로 조건부 가져오기 금지 (M-03).

## 네이티브 경계

- `ios/` · `android/` 는 생성물 — 손대지 않는다. config plugin 은 기본 mod 로 설정만, dangerous mod 는 `modules/` 파일 복사 · 타깃 연결에만 (M-04).
- 네이티브 코드는 진짜 소스 파일로(로컬 Expo 모듈 먼저). 라이브러리 소스 템플릿은 정확한 버전에 묶인 `pnpm patch` 로 고칠 수 있다. plugin 안에서 Kotlin · Swift 를 문자열로 만들지 않는다 (M-05).
- 번들 ID 에서 나오는 값(App Group · 키체인 그룹 · 스킴)은 `app.config.ts` 에서 계산해 `extra` 로, JS 는 `Constants.expoConfig` 로 읽는다 (M-06).
- 라이브러리는 RN 코어 → Expo SDK → 서드파티 순서, 설치는 `apps/mobile` 에서 `npx expo install` 로만. 다시 빌드가 필요하면 PR 의 "네이티브 빌드 필요" 칸에 표시. Expo 문서는 `expo` 메이저 버전 것을 본다 (M-07).

## 런타임 경계

- 웹뷰 안에서는 우리 웹과 정해 둔 출처(카카오 로그인 등)만 — 출처는 `URL` 로 파싱해 정확히 비교, 보안 기본값은 바꾸지 않고, 주입 스크립트에 비밀을 담지 않는다 (M-08).
- 웹 ↔ 앱 메시지는 `packages/shared` 의 `app-bridge.ts` 한 곳(결정 기록 0020). 출처 · 스키마로 거른 뒤에만 쓰고 더하기만 한다. 새 메시지는 만들기 전에 사람에게 묻는다 (M-09).
- JS 진입점을 더하면 앱과 같이 쓰는 것과 막는 방법을 결정 기록에 (M-10).

## RN 화면

- 색 · 글자 · 그림자는 `@checkout/shared` 의 `designTokens`, 간격 · 반경 · 크기는 토큰 단계의 숫자. 토큰에 없는 시안 값은 `⚠️ C-56 예외:` 주석 (M-11).
- 접근성은 `role` · `aria-*`(RN 이 바꿔 넘기지 않는 `Text` 의 `aria-live` · `ActivityIndicator` 의 `aria-label` 은 `accessibility*` + 이유), 글자 크기는 시스템 배율을 따르고 끄면 이유를 적는다 (M-12).
- 앱 확장 안의 화면만 React Query 없이 리듀서 + 직접 호출. 본앱 RN 화면은 웹 React Query 기준 그대로 (M-13).

## 시험 · 확인

- 앱 시험은 Jest(`jest-expo`) + React Native Testing Library, 상태가 여럿인 RN 화면은 상태별 컴포넌트 시험. 러너를 바꾸기 전까지는 지금 러너(Vitest)로 `src/**/*.test.ts` 에 쓴다 (M-14).
- 앱을 바꾼 PR 은 iOS · Android 둘 다 확인한 표. 웹뷰 동작에 닿으면 휴대폰 브라우저도 (M-15).
- 새 네이티브 기능은 결정 기록에 여섯 질문(넣는 방법 / 권한 / 런타임 / 저장 / 웹과의 관계 / 빌드·확인) (M-16).
