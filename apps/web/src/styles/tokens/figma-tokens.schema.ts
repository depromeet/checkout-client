import { z } from 'zod';

/** Figma 에서 내보낸 토큰 JSON(`figma-tokens.json`)의 모양 — 다르면 토큰을 만들기 전에 멈춘다 */

const aliasSchema = z.object({ alias: z.string() });
const variableValueSchema = z.union([z.string(), z.number(), aliasSchema]);

const variableSchema = z.object({
  name: z.string(),
  type: z.enum(['COLOR', 'FLOAT', 'STRING', 'BOOLEAN']),
  values: z.record(z.string(), variableValueSchema),
  /** Figma 쓰임 범위(CORNER_RADIUS · WIDTH_HEIGHT · GAP …) — Component 숫자 토큰의 Tailwind 이름공간을 정한다 */
  scopes: z.array(z.string()).optional(),
  /** 웹 이름을 안 적은 변수는 내보내기에 따라 `{}` · `null` 둘 다 온다 */
  codeSyntax: z.object({ WEB: z.string().optional() }).nullish(),
});

const collectionSchema = z.object({
  name: z.string(),
  modes: z.array(z.string()),
  defaultMode: z.string(),
  variables: z.array(variableSchema),
});

const textStyleSchema = z.object({
  name: z.string(),
  fontStyle: z.string(),
  fontSize: z.number(),
  lineHeight: z.object({ unit: z.literal('PIXELS'), value: z.number() }),
  letterSpacing: z.object({ unit: z.literal('PERCENT'), value: z.number() }),
});

const effectSchema = z.object({
  type: z.string(),
  color: z.string().optional(),
  offset: z.object({ x: z.number(), y: z.number() }).optional(),
  radius: z.number(),
  spread: z.number().optional(),
  visible: z.boolean(),
});

const effectStyleSchema = z.object({
  name: z.string(),
  effects: z.array(effectSchema),
});

export const figmaTokensSchema = z.object({
  source: z.object({ file: z.string(), exportedAt: z.string() }),
  collections: z.array(collectionSchema),
  textStyles: z.array(textStyleSchema),
  effectStyles: z.array(effectStyleSchema),
});

export type FigmaTokens = z.infer<typeof figmaTokensSchema>;
export type FigmaVariable = z.infer<typeof variableSchema>;
export type FigmaTextStyle = z.infer<typeof textStyleSchema>;
export type FigmaEffectStyle = z.infer<typeof effectStyleSchema>;
export type FigmaEffect = z.infer<typeof effectSchema>;
