import type { ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * 쿼리 훅 테스트용 감싸기 (C-50). 테스트마다 새로 만들어 캐시가 섞이지 않게 하고,
 * 재시도를 꺼서 실패가 곧바로 드러나게 한다.
 */
export function createQueryWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function QueryWrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
  }
  return { queryClient, wrapper: QueryWrapper };
}
