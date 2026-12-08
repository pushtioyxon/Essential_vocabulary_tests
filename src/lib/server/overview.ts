import { pct } from "../config";
import type { Overview, UnitStat } from "../types";
import { getStore } from "./db";

const DAY = 24 * 60 * 60 * 1000;

export async function teacherOverview(): Promise<Overview> {
  const store = getStore();
  const [students, attempts, unlocked] = await Promise.all([
    store.students(),
    store.recentAttempts(5000),
    store.getUnlocked(),
  ]);

  const units: UnitStat[] = [];
  for (const unit of unlocked) {
    const list = attempts.filter((a) => a.unit === unit);
    const words = new Map<string, { word: string; wrong: number; seen: number }>();
    for (const a of list) {
      for (const ans of a.answers) {
        const w = words.get(ans.word) ?? { word: ans.word, wrong: 0, seen: 0 };
        w.seen++;
        if (!ans.ok) w.wrong++;
        words.set(ans.word, w);
      }
    }
    units.push({
      unit,
      attempts: list.length,
      students: new Set(list.map((a) => a.userId)).size,
      avgPct: list.length ? Math.round(list.reduce((s, a) => s + pct(a.score, a.total), 0) / list.length) : 0,
      hardest: [...words.values()]
        .filter((w) => w.wrong > 0)
        .sort((a, b) => b.wrong / b.seen - a.wrong / a.seen || b.wrong - a.wrong)
        .slice(0, 5),
    });
  }

  const totalAttempts = students.reduce((s, st) => s + st.attempts, 0);
  const now = Date.now();
  return {
    unlocked,
    students,
    units,
    totals: {
      students: students.length,
      attempts: totalAttempts,
      avgPct: attempts.length
        ? Math.round(attempts.reduce((s, a) => s + pct(a.score, a.total), 0) / attempts.length)
        : 0,
      activeToday: students.filter((s) => now - new Date(s.lastSeen).getTime() < DAY).length,
    },
  };
}
