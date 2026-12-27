import { z } from 'zod';

// I-10 `POST /api/v1/import/images` — 이미지 올리기. 올리기만 하고 저장물은 만들지 않는다
// 올렸으면 201, 같은 이미지를 이미 담았으면 200 이고 alreadySaved 가 참이다
export const uploadImageSchema = z.discriminatedUnion('alreadySaved', [
  z.object({
    alreadySaved: z.literal(false),
    /** 담기(I-11)에 넣는 값. 올린 지 24시간이 지나면 쓸 수 없다 */
    imageId: z.string(),
  }),
  z.object({
    alreadySaved: z.literal(true),
    /** 이미 담은 저장물 */
    savedItemId: z.number().int(),
  }),
]);

export type UploadImageResult = z.infer<typeof uploadImageSchema>;
