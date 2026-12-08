import type { NextRequest } from "next/server";
import { getTelegramUser, isTeacher } from "@/lib/server/auth";
import { getStore } from "@/lib/server/db";
import type { MeResponse } from "@/lib/types";

export async function GET(req: NextRequest) {
  const user = getTelegramUser(req);
  if (!user) return Response.json({ error: "Telegram orqali oching" }, { status: 401 });

  try {
    const store = getStore();
    await store.upsertUser(user);
    const [bests, unlocked] = await Promise.all([store.userBests(user.id), store.getUnlocked()]);
    const body: MeResponse = {
      user: { id: user.id, firstName: user.first_name, photoUrl: user.photo_url ?? null },
      isTeacher: isTeacher(req),
      bests,
      unlocked,
    };
    return Response.json(body);
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Ma’lumotlar bazasi xatosi" }, { status: 500 });
  }
}
