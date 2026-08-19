import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Sign out. Better Auth owns the session, so "logout" == ending the active
 * Better Auth session server-side (the client also calls `authClient.signOut()`
 * directly, which hits `/api/auth/sign-out`; this route mirrors that for any
 * server-side callers).
 */
export async function POST(request: Request) {
  try {
    const res = await auth.api.signOut({ headers: request.headers, asResponse: true });
    const nextRes = NextResponse.json({ ok: true });
    res.headers.forEach((value, key) => {
      if (key.toLowerCase() === "set-cookie") nextRes.headers.append("set-cookie", value);
    });
    return nextRes;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ error: "Logout failed" }, { status: 500 });
  }
}
