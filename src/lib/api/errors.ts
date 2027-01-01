/** Asked for something that is not there, or is not this person's to see. */
export class NotFoundError extends Error {
  override name = "NotFoundError";
}
