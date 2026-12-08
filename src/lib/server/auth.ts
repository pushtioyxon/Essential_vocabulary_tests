import crypto from "node:crypto";
import type { NextRequest } from "next/server";
import { verifyInitData, type TgUser } from "./telegram";

const DEV = process.env.NODE_ENV === "development";

/** Lokal ishlab chiqishda Telegram'siz ochilganda ishlatiladigan foydalanuvchi. */
const DEV_USER: TgUser = { id: 1000, first_name: "Test", last_name: "O‘quvchi" };

export const TEACHER_COOKIE = "teacher_session";
const TEACHER_SESSION_DAYS = 30;

export function adminIds(): Set<number> {
  return new Set(
    (process.env.ADMIN_IDS ?? "")
      .split(/[\s,]+/)
      .map(Number)
      .filter((n) => Number.isInteger(n) && n > 0),
  );
}

/** So'rovdagi Telegram foydalanuvchisini qaytaradi (imzo tekshirilgan holda). */
export function getTelegramUser(req: NextRequest): TgUser | null {
  const initData = req.headers.get("x-telegram-init-data");
  const token = process.env.BOT_TOKEN;
  if (initData && token) {
    const user = verifyInitData(initData, token);
    if (user) return user;
  }
  return DEV ? DEV_USER : null;
}

function sessionSecret() {
  return process.env.SESSION_SECRET || process.env.BOT_TOKEN || process.env.TEACHER_PASSWORD || "";
}

function sign(payload: string) {
  return crypto.createHmac("sha256", sessionSecret()).update(payload).digest("hex");
}

export function createTeacherSession() {
  const exp = Date.now() + TEACHER_SESSION_DAYS * 24 * 60 * 60 * 1000;
  return { value: `${exp}.${sign(`teacher:${exp}`)}`, maxAge: TEACHER_SESSION_DAYS * 24 * 60 * 60 };
}

function validTeacherCookie(value: string | undefined) {
  if (!value || !sessionSecret()) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = Buffer.from(sign(`teacher:${exp}`), "hex");
  const given = Buffer.from(sig, "hex");
  return given.length === expected.length && crypto.timingSafeEqual(given, expected);
}

export function safeEqual(a: string, b: string) {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

/** O'qituvchi: ADMIN_IDS dagi Telegram foydalanuvchi yoki parol bilan kirgan brauzer. */
export function isTeacher(req: NextRequest): boolean {
  if (validTeacherCookie(req.cookies.get(TEACHER_COOKIE)?.value)) return true;
  const user = getTelegramUser(req);
  if (!user) return false;
  if (DEV && user.id === DEV_USER.id) return true;
  return adminIds().has(user.id);
}

export function hasTeacherCookie(req: NextRequest) {
  return validTeacherCookie(req.cookies.get(TEACHER_COOKIE)?.value);
}
