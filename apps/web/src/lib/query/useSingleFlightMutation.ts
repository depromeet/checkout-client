import { useCallback } from 'react';

import {
  type DefaultError,
  hashKey,
  type MutationKey,
  useMutation,
  type UseMutationOptions,
  useQueryClient,
} from '@tanstack/react-query';

import { isAlreadyPending } from '@/lib/query/utils';

export interface SingleFlightMutationOptions<
  TData,
  TError,
  TVariables,
  TOnMutateResult,
> extends UseMutationOptions<TData, TError, TVariables, TOnMutateResult> {
  /** 진행 중인 같은 요청을 이 키로 찾는다 — 뮤테이션마다 다르게 */
  mutationKey: MutationKey;
}

/**
 * 진행 중인 같은 요청(같은 키 · 같은 변수)이 있으면 `mutate` 를 무시하는 `useMutation` — 연타 · 중복 제출을 한 번만 보낸다.
 * 진행 중인 것은 뮤테이션 캐시에서 센다(C-27). `mutate` 를 부르면 그 자리에서 pending 이 되어,
 * 다시 그리기 전에 두 번 눌러도 두 번째는 걸러진다 — 화면의 `isPending` 만으로는 못 막는다.
 * 걸러진 호출의 `mutate(vars, { onSuccess })` 콜백은 불리지 않는다 — 먼저 보낸 호출의 콜백만 불린다.
 * `mutateAsync` 는 거르지 않는다 — 앞 결과를 기다린 뒤 보내는 연속 요청(C-24)에 쓴다.
 * `mutateAsyncOnce` 는 `mutate` 처럼 거르고(걸러지면 `undefined`) 결과를 프로미스로 준다. `mutate(vars, { onError })` 의 콜백은
 * 화면이 구독하고 있을 때만 불려, 화면이 `<Activity>` 로 숨겨진 동안(cacheComponents 로 다른 화면에 감) 끝나면 불리지 않는다.
 * 프로미스는 구독과 상관없이 끝나므로, 숨겨져도 끝난 뒤 처리(입력창 되돌리기 등)가 돌아야 하면 이것을 쓴다.
 * `mutate` 는 `useMutation` 의 것처럼 고정된 함수다 — 효과 의존성에 넣어도(상세 진입의 조회 기록 등) 다시 그릴 때마다 또 보내지 않는다.
 */
export function useSingleFlightMutation<
  TData = unknown,
  TError = DefaultError,
  TVariables = void,
  TOnMutateResult = unknown,
>(
  options: SingleFlightMutationOptions<
    TData,
    TError,
    TVariables,
    TOnMutateResult
  >,
) {
  const queryClient = useQueryClient();
  const { mutate: baseMutate, ...mutation } = useMutation(options);
  // 키에 id 를 넣으면 그릴 때마다 새 배열이라 키 내용(hashKey)으로 비교한다 — 같은 키면 같은 함수
  const keyHash = hashKey(options.mutationKey);

  // 진행 중인 같은 요청이 있나 — `mutate` 는 변수 없이도 부를 수 있어(TVariables = void) 받는 값은 넓게 둔다
  const isSamePending = useCallback(
    (variables: unknown) => {
      const pendingVariables = queryClient
        .getMutationCache()
        .findAll({
          status: 'pending',
          predicate: ({ options: { mutationKey } }) =>
            mutationKey !== undefined && hashKey(mutationKey) === keyHash,
        })
        .map((pending) => pending.state.variables);
      return isAlreadyPending(pendingVariables, variables);
    },
    [queryClient, keyHash],
  );

  // C-20: 효과 의존성에 넣는 쪽이 있어 참조를 고정한다(useMutation 의 mutate 와 같게)
  const mutate = useCallback<typeof baseMutate>(
    (...args) => {
      if (isSamePending(args[0])) return;
      baseMutate(...args);
    },
    [isSamePending, baseMutate],
  );

  const { mutateAsync } = mutation;
  const mutateAsyncOnce = useCallback(
    (variables: TVariables) =>
      isSamePending(variables) ? undefined : mutateAsync(variables),
    [isSamePending, mutateAsync],
  );

  return { ...mutation, mutate, mutateAsyncOnce };
}
