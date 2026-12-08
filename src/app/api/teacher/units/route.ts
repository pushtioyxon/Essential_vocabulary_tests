import type { NextRequest } from "next/server";
import { isValidUnit } from "@/lib/config";
import { isTeacher } from "@/lib/server/auth";
import { getStore } from "@/lib/server/db";

/** O'qituvchi unitlarni ochadi yoki yopadi: { unlocked: number[] }. */
export async function PUT(req: NextRequest) {
  if (!isTeacher(req)) return Response.json({ error: "Ruxsat yo‘q" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { unlocked?: unknown } | null;
  if (!Array.isArray(body?.unlocked) || !body.unlocked.every((u) => isValidUnit(Number(u)))) {
    return Response.json({ error: "Noto‘g‘ri so‘rov" }, { status: 400 });
  }
  try {
    return Response.json({ unlocked: await getStore().setUnlocked(body.unlocked.map(Number)) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Saqlanmadi" }, { status: 500 });
  }
}
