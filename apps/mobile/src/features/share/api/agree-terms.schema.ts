import { z } from 'zod';

// A-4 POST /members/me/terms-agreements — 204, 본문 없음
export const agreeTermsSchema = z.null();
