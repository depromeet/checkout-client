import { z } from 'zod';

// 채팅 API(C-1 ~ C-4)가 같이 쓰는 조각 — 서버 「API 스펙 — 채팅 (초안)」 2절 "공통 모양"

export const messageRoleSchema = z.enum(['USER', 'ASSISTANT']);

/** 질문은 늘 `DONE`. 답변은 `GENERATING`(만드는 중) → `DONE` | `FAILED` */
export const messageStatusSchema = z.enum(['GENERATING', 'DONE', 'FAILED']);

/** `FAILED` 일 때만 온다. `LIMIT_EXCEEDED` 는 하루 질문 한도를 넘은 것 */
export const failCodeSchema = z.enum(['ERROR', 'LIMIT_EXCEEDED']);

/** `IMAGE` 를 누르면 원문을 열지 않고 상세로 간다 (CHAT-02) */
const referenceItemTypeSchema = z.enum(['LINK', 'IMAGE']);

const savedItemReferenceSchema = z.object({
  savedItemId: z.number(),
  deleted: z.literal(false),
  itemType: referenceItemTypeSchema,
  /**
   * 목록에 보이는 제목 — 메모만 있으면 메모 글. 제목 없이 오는 저장물도 있다(정리 실패 뒤 메모로 분류된 저장물, 12/10 dev).
   * 스펙엔 삭제된 저장물만 null 이라 서버 파트에 알렸다(#181). 없으면 가져오기 카드처럼 원문 주소를 보인다
   */
  title: z.string().nullable(),
  savedAt: z.iso.datetime(),
  /** 바로 열 수 있는 주소 — 유튜브 시작 시점이 있으면 서버가 붙여 준다 (서버 답변 12/2 5번). 이미지면 기한이 있는 이미지 주소라 글자로 보여 주지 않는다 */
  originalUrl: z.string(),
  /** 참이면 답변에 쓴 저장물, 거짓이면 찾았지만 쓰지 않은 저장물이라 화면에 보여 주지 않는다 (CHAT-02) */
  cited: z.boolean(),
  /** 참이면 "메모" 뱃지 — 내용 없이 메모만 있는 저장물 */
  memoOnly: z.boolean(),
});

// 삭제된 저장물은 "삭제된 정보예요."로 보이고 누를 수 없다.
// 제목 · 주소는 null, 메모 뱃지는 없고, 저장일 · 답변에 썼는지는 그대로 온다 (서버 답변 12/2 4번)
const deletedReferenceSchema = z.object({
  savedItemId: z.number(),
  deleted: z.literal(true),
  itemType: referenceItemTypeSchema,
  title: z.null(),
  savedAt: z.iso.datetime(),
  originalUrl: z.null(),
  cited: z.boolean(),
  memoOnly: z.literal(false),
});

/** 답변의 관련 저장물. 최대 5개, 답변에 쓴 것(`cited`)이 먼저 온다. 화면은 쓴 것만 이 순서대로 보여 준다 */
export const referenceSchema = z.discriminatedUnion('deleted', [
  savedItemReferenceSchema,
  deletedReferenceSchema,
]);

export const messageSchema = z.object({
  id: z.number(),
  role: messageRoleSchema,
  status: messageStatusSchema,
  /** 만드는 중이거나 실패하면 빈 문자열. 답변 글은 굵게 · 목록 · 줄바꿈만 쓴다 */
  content: z.string(),
  failCode: failCodeSchema.nullable(),
  /** 참이면 [다시 시도하기]를 보여 준다 — 대화의 마지막 메시지가 `ERROR` 실패일 때만 참 */
  retryable: z.boolean(),
  createdAt: z.iso.datetime(),
  /** 질문과 실패한 답변은 빈 배열 */
  references: z.array(referenceSchema),
});

export const dailyLimitSchema = z.object({
  /** 오늘 쓴 질문 수. 실패한 질문은 세지 않는다 */
  used: z.number().int(),
  limit: z.number().int(),
  /** 다시 채워지는 시각 */
  resetAt: z.iso.datetime(),
});

export type ChatMessage = z.infer<typeof messageSchema>;
export type MessageStatus = z.infer<typeof messageStatusSchema>;
export type FailCode = z.infer<typeof failCodeSchema>;
export type Reference = z.infer<typeof referenceSchema>;
export type DailyLimit = z.infer<typeof dailyLimitSchema>;
