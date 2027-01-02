import { queryOptions, skipToken } from '@tanstack/react-query';

import {
  CHECK_LINKS_MAX,
  checkLinks,
} from '@/features/bulk-import/bulk-import-api';
import {
  type ExportFile,
  readExportFile,
} from '@/features/bulk-import/export-file';
import { checkInBatches, indexLinkChecks } from '@/features/bulk-import/utils';

const ALL = ['bulk-import'] as const;

// 둘 다 한 번 고른 파일에만 쓰는 값이라 저절로 다시 받지 않고, 화면을 떠나면 지운다 — 보낸 사람 이름 · 링크를 메모리에 남기지 않는다.
// 연결이 끊겨 있으면 기다리지 않고 바로 실패한다 — 기다리면 "찾고 있어요"에서 멈춘다
const ONE_TIME = {
  staleTime: Infinity,
  gcTime: 0,
  networkMode: 'always',
} as const;

export const bulkImportQueries = {
  all: ALL,
  /** 파일에서 찾은 링크 — 기기 안에서만 읽는다 */
  found: (exportFile: ExportFile) =>
    queryOptions({
      // 파일은 키에서 빈 객체로 적혀 `id` 가 파일을 가른다
      queryKey: [...ALL, 'found', exportFile],
      queryFn: () => readExportFile(exportFile),
      // 같은 파일은 다시 읽어도 결과가 같다
      retry: false,
      ...ONE_TIME,
    }),
  /** I-6 이미 담은 링크 확인. 1,000개씩 차례로 보낸다. 확인할 링크가 없으면 부르지 않는다 */
  linkChecks: (urls: readonly string[]) =>
    queryOptions({
      queryKey: [...ALL, 'link-checks', urls],
      queryFn:
        urls.length === 0
          ? skipToken
          : ({ signal }) =>
              checkInBatches(urls, CHECK_LINKS_MAX, (batch) =>
                checkLinks(batch, signal),
              ),
      select: indexLinkChecks,
      ...ONE_TIME,
    }),
};
