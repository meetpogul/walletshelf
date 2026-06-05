import { z } from "zod";

/**
 * Validate URL search params against a Zod schema.
 * Returns parsed data or null if validation fails.
 */
export function validateSearchParams<T extends z.ZodSchema>(
  request: Request,
  schema: T,
): z.infer<T> | null {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const result = schema.safeParse(params);
  return result.success ? result.data : null;
}

/**
 * Common schemas for API query params.
 */
export const syncParamsSchema = z.object({
  since: z.string().datetime().optional(),
});

export const paginationParamsSchema = z.object({
  page: z.coerce.number().int().positive().optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
});
