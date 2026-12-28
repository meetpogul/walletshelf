// The database answers with at most 1,000 rows at a time.
export const PAGE_SIZE = 1000;

type Page<T> = { data: T[] | null; error: { message: string } | null };

// Reads page after page until a short one. The query must have a fixed order.
export async function readAllRows<T>(
  readPage: (from: number, to: number) => PromiseLike<Page<T>>,
) {
  const rows: T[] = [];

  for (;;) {
    const { data, error } = await readPage(
      rows.length,
      rows.length + PAGE_SIZE - 1,
    );
    if (error) throw new Error(error.message);

    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}
