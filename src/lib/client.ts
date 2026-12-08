"use client";

export const tg = () => (typeof window === "undefined" ? undefined : window.Telegram?.WebApp);

/** Telegram ichida ochilganmi (initData bor bo'lsa — ha). */
export const inTelegram = () => Boolean(tg()?.initData);

const supports = (v: string) => {
  const app = tg();
  return Boolean(app?.initData && app.isVersionAtLeast?.(v));
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      "content-type": "application/json",
      "x-telegram-init-data": tg()?.initData ?? "",
      ...init?.headers,
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Xatolik yuz berdi");
  return data as T;
}

export function haptic(kind: "success" | "error" | "tap") {
  const h = supports("6.1") ? tg()?.HapticFeedback : undefined;
  if (!h) return;
  if (kind === "tap") h.impactOccurred("light");
  else h.notificationOccurred(kind);
}

export function setTelegramColors(bg: string) {
  if (!supports("6.1")) return;
  try {
    tg()?.setHeaderColor(bg);
    tg()?.setBackgroundColor(bg);
  } catch {}
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** So'zni inglizcha talaffuz qiladi (brauzerning ichki ovozi bilan). */
export function speak(text: string) {
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-US";
  u.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(u);
}

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function timeAgo(isoDate: string) {
  const diff = (Date.now() - new Date(isoDate).getTime()) / 1000;
  if (diff < 60) return "hozirgina";
  if (diff < 3600) return `${Math.floor(diff / 60)} daqiqa oldin`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} soat oldin`;
  if (diff < 7 * 86400) return `${Math.floor(diff / 86400)} kun oldin`;
  return new Date(isoDate).toLocaleDateString("ru-RU");
}

export function formatDuration(ms: number) {
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  return m ? `${m} daq ${s % 60} s` : `${s} s`;
}
