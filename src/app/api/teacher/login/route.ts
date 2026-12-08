import type { NextRequest } from "next/server";
import { TEACHER_COOKIE, createTeacherSession, safeEqual } from "@/lib/server/auth";

/** Brauzerda (Telegram'siz) o'qituvchi paneliga parol bilan kirish. */
export async function POST(req: NextRequest) {
  const expected = process.env.TEACHER_PASSWORD;
  if (!expected) {
    return Response.json({ error: "TEACHER_PASSWORD sozlanmagan" }, { status: 503 });
  }
  const body = (await req.json().catch(() => null)) as { password?: unknown } | null;
  const password = typeof body?.password === "string" ? body.password : "";
  if (!password || !safeEqual(password, expected)) {
    await new Promise((r) => setTimeout(r, 600));
    return Response.json({ error: "Parol noto‘g‘ri" }, { status: 401 });
  }

  const { value, maxAge } = createTeacherSession();
  const res = Response.json({ ok: true });
  res.headers.append(
    "Set-Cookie",
    `${TEACHER_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${
      process.env.NODE_ENV === "production" ? "; Secure" : ""
    }`,
  );
  return res;
}

export async function DELETE() {
  const res = Response.json({ ok: true });
  res.headers.append("Set-Cookie", `${TEACHER_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax`);
  return res;
}
