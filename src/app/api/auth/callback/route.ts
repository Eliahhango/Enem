import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient, isSupabaseConfigured } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = req.nextUrl.searchParams.get("next") || "/dashboard";

  if (code && isSupabaseConfigured()) {
    const res = NextResponse.redirect(new URL(next, req.url));
    const supabase = await createSupabaseServerClient(req, res);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return res;
    }
  }

  return NextResponse.redirect(new URL("/login", req.url));
}
