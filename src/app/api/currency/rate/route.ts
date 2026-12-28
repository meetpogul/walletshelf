import { NextResponse } from "next/server";
import { z } from "zod";

const querySchema = z.object({
  from: z.enum(["USD", "CAD", "EUR"]),
});

const responseSchema = z.object({
  base: z.string(),
  date: z.string(),
  quote: z.string(),
  rate: z.number().positive(),
});

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    from: url.searchParams.get("from"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Choose USD, CAD, or EUR." },
      { status: 400 },
    );
  }

  try {
    const response = await fetch(
      `https://api.frankfurter.dev/v2/rate/${parsed.data.from}/INR`,
      { next: { revalidate: 60 * 60 }, signal: AbortSignal.timeout(8_000) },
    );
    if (!response.ok) {
      throw new Error("Exchange-rate provider unavailable.");
    }

    const rate = responseSchema.parse(await response.json());
    return NextResponse.json(rate, {
      headers: {
        "Cache-Control": "private, max-age=0, s-maxage=3600",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Current exchange rate is unavailable." },
      { status: 503 },
    );
  }
}
