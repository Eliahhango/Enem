import { NextRequest, NextResponse } from "next/server";
import { isSafeInternalPath } from "@/lib/url";
import {
  applyBufferedCookies,
  BufferedCookie,
  createSupabaseServerClient,
  isSupabaseConfigured,
} from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const next = isSafeInternalPath(req.nextUrl.searchParams.get("next")) || "/intelligence";

  if (code && isSupabaseConfigured()) {
    const cookieBuffer: BufferedCookie[] = [];
    const supabase = await createSupabaseServerClient(req, cookieBuffer);
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(new URL(next, req.url));
      applyBufferedCookies(res, cookieBuffer);
      return res;
    }
  }

  return NextResponse.redirect(new URL("/login", req.url));
}
