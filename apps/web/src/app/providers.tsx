'use client';

import type { ReactNode } from 'react';

import { QueryClientProvider } from '@tanstack/react-query';

import { getQueryClient } from '@/lib/query/get-query-client';

// React Query 개발 도구는 화면 아래 구석 버튼이 하단 탭을 가려 뺐다. 필요하면 `<ReactQueryDevtools />` 를 다시 넣는다
export function Providers({ children }: { children: ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
