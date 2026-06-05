export function getSinceParam(request: Request) {
  const { searchParams } = new URL(request.url);
  const since = searchParams.get("since");

  return since && !Number.isNaN(Date.parse(since)) ? since : null;
}

export function filterRowsSince<TData extends { updated_at?: string | null }>(
  rows: TData[],
  since: string | null,
) {
  if (!since) {
    return rows;
  }

  return rows.filter((row) => row.updated_at && row.updated_at > since);
}

export function filterOneSince<TData extends { updated_at?: string | null }>(
  row: TData | null,
  since: string | null,
) {
  if (!row || !since) {
    return row;
  }

  return row.updated_at && row.updated_at > since ? row : null;
}
