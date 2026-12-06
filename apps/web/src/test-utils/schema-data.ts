import type { z } from 'zod';

/**
 * 응답 모양 테스트 데이터를 스키마로 만든다 (C-45). 기본값에 덮어쓸 값을 얹어 스키마를 통과시킨다.
 * 덮어쓴 키에 오타가 있으면 Zod 가 조용히 버리므로, 스키마에 없는 키는 여기서 막는다.
 */
export function buildFromSchema<T extends z.ZodObject>(
  schema: T,
  defaults: z.input<T>,
  overrides: Partial<z.input<T>> = {},
): z.output<T> {
  const unknownKeys = Object.keys(overrides).filter(
    (key) => !(key in schema.shape),
  );
  if (unknownKeys.length > 0)
    throw new Error(`스키마에 없는 키: ${unknownKeys.join(', ')}`);
  return schema.parse({ ...defaults, ...overrides });
}
