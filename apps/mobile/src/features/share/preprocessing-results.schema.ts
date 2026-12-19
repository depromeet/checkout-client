import { z } from 'zod';

// 사파리 공유 사전 처리 결과(`InitialProps.preprocessingResults`) — 앱의 `share-preprocessing.js` 가 페이지 안에서 만든다.
// 페이지에서 온 값이라 믿지 않고 검사한다. 모양이 다르면 없는 것으로 본다(제목은 호스트로 대신한다).
export const preprocessingResultsSchema = z.object({
  /** 페이지 주소(`window.location.href`) */
  url: z.string(),
  /** 글 제목(`og:title`, 없으면 `document.title`). 둘 다 없으면 빈 글자 */
  title: z.string(),
});

export type PreprocessingResults = z.infer<typeof preprocessingResultsSchema>;
