import type { NextRequest } from "next/server";
import { isValidUnit, starsFor } from "@/lib/config";
import { getTelegramUser } from "@/lib/server/auth";
import { getStore } from "@/lib/server/db";
import type { AnswerRec, Dir } from "@/lib/types";
import { getUnitWords } from "@/lib/words";

type Body = {
  unit?: unknown;
  durationMs?: unknown;
  answers?: { i?: unknown; dir?: unknown; choice?: unknown }[];
};

/** Test natijasini saqlaydi. Ball serverda qayta hisoblanadi. */
export async function POST(req: NextRequest) {
  const user = getTelegramUser(req);
  if (!user) return Response.json({ error: "Telegram orqali oching" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as Body | null;
  const unit = Number(body?.unit);
  if (!body || !isValidUnit(unit) || !Array.isArray(body.answers)) {
    return Response.json({ error: "Noto‘g‘ri so‘rov" }, { status: 400 });
  }

  const words = getUnitWords(unit);
  let store;
  try {
    store = getStore();
    if (!(await store.getUnlocked()).includes(unit)) {
      return Response.json({ error: "Bu unit hali yopiq" }, { status: 403 });
    }
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Ma’lumotlar bazasi xatosi" }, { status: 500 });
  }

  const seen = new Set<number>();
  const answers: AnswerRec[] = [];
  for (const a of body.answers) {
    const i = Number(a?.i);
    const dir: Dir = a?.dir === "ue" ? "ue" : "eu";
    if (!Number.isInteger(i) || !words[i] || seen.has(i) || typeof a.choice !== "string") continue;
    seen.add(i);
    const correct = dir === "eu" ? words[i].uz : words[i].word;
    answers.push({ i, word: words[i].word, dir, choice: a.choice.slice(0, 200), ok: a.choice === correct });
  }
  if (!answers.length) return Response.json({ error: "Javoblar yo‘q" }, { status: 400 });

  const score = answers.filter((a) => a.ok).length;
  const total = words.length;
  const durationMs = Math.max(0, Math.min(Number(body.durationMs) || 0, 6 * 60 * 60 * 1000));

  try {
    await store.upsertUser(user);
    await store.addAttempt(user.id, { unit, score, total, durationMs, answers });
    return Response.json({ score, total, stars: starsFor(score, total) });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "Natija saqlanmadi" }, { status: 500 });
  }
}
