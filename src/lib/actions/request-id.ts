import { z } from "zod";

// One id per submission, kept when it is queued and resent, so that the server
// can tell a repeat from a second entry.
export const REQUEST_ID_FIELD = "request_id";

export function requestIdFrom(formData: FormData): string | null {
  const id = z.uuid().safeParse(formData.get(REQUEST_ID_FIELD));

  return id.success ? id.data : null;
}
