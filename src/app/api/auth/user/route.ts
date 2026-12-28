import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";

import { getSupabaseAndUser } from "@/features/auth/server/session";
import { SERVER_UNREACHABLE_MESSAGE } from "@/shared/application/outage";

export async function GET() {
  try {
    const { supabase } = await getSupabaseAndUser();
    const { data, error } = await supabase.auth.getUser();

    if (error) {
      throw error;
    }

    return NextResponse.json({
      email: data.user?.email ?? null,
      id: data.user?.id ?? null,
      // A Google-only account has no password to type before choosing one.
      hasPassword:
        data.user?.identities?.some(
          (item: { provider: string }) => item.provider === "email",
        ) ?? false,
    });
  } catch (error) {
    unstable_rethrow(error);
    if (
      error instanceof Error &&
      error.message === SERVER_UNREACHABLE_MESSAGE
    ) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }

    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unauthorized",
      },
      { status: 401 },
    );
  }
}
