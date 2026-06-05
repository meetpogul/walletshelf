import { NextResponse } from "next/server";

import { getSupabaseAndUser } from "@/features/auth/server/session";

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
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unauthorized",
      },
      { status: 401 },
    );
  }
}
