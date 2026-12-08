import { neon } from "@neondatabase/serverless";
import { DEFAULT_UNLOCKED, normalizeUnits } from "../config";
import type { AnswerRec, Attempt, Student, UnitBest } from "../types";
import type { TgUser } from "./telegram";

export type NewAttempt = Omit<Attempt, "id" | "createdAt">;
export type RawAttempt = { userId: number; unit: number; score: number; total: number; answers: AnswerRec[] };

export interface Store {
  upsertUser(u: TgUser): Promise<void>;
  addAttempt(userId: number, a: NewAttempt): Promise<Attempt>;
  userBests(userId: number): Promise<UnitBest[]>;
  students(): Promise<Student[]>;
  student(id: number): Promise<{ student: Student | null; attempts: Attempt[] }>;
  recentAttempts(limit: number): Promise<RawAttempt[]>;
  /** O'qituvchi ochgan unitlar. */
  getUnlocked(): Promise<number[]>;
  setUnlocked(units: number[]): Promise<number[]>;
}

const iso = (v: unknown) => new Date(v as string).toISOString();

/* ---------------- Postgres (Vercel Marketplace → Neon) ---------------- */

function postgresStore(url: string): Store {
  const sql = neon(url);
  let ready: Promise<void> | null = null;

  const init = () =>
    (ready ??= (async () => {
      await sql`create table if not exists users (
        id bigint primary key,
        first_name text not null,
        last_name text,
        username text,
        photo_url text,
        created_at timestamptz not null default now(),
        last_seen timestamptz not null default now()
      )`;
      await sql`create table if not exists attempts (
        id serial primary key,
        user_id bigint not null references users(id) on delete cascade,
        unit int not null,
        score int not null,
        total int not null,
        duration_ms int not null default 0,
        answers jsonb not null default '[]',
        created_at timestamptz not null default now()
      )`;
      await sql`create index if not exists attempts_user_unit_idx on attempts (user_id, unit)`;
      await sql`create index if not exists attempts_created_idx on attempts (created_at desc)`;
      await sql`create table if not exists settings (
        key text primary key,
        value jsonb not null,
        updated_at timestamptz not null default now()
      )`;
    })().catch((e) => {
      ready = null;
      throw e;
    }));

  type Row = Record<string, unknown>;
  const toStudent = (r: Row): Student => {
    const bests = ((r.bests as Row[]) ?? []).map((b) => ({
      unit: Number(b.unit),
      best: Number(b.best),
      total: Number(b.total),
      attempts: Number(b.attempts),
    }));
    return {
      id: Number(r.id),
      firstName: String(r.first_name),
      lastName: (r.last_name as string) ?? null,
      username: (r.username as string) ?? null,
      photoUrl: (r.photo_url as string) ?? null,
      lastSeen: iso(r.last_seen),
      attempts: bests.reduce((s, b) => s + b.attempts, 0),
      bests,
    };
  };
  const toAttempt = (r: Row): Attempt => ({
    id: Number(r.id),
    unit: Number(r.unit),
    score: Number(r.score),
    total: Number(r.total),
    durationMs: Number(r.duration_ms),
    createdAt: iso(r.created_at),
    answers: (r.answers as AnswerRec[]) ?? [],
  });

  const studentsQuery = (id: number | null) => sql`
    select u.id, u.first_name, u.last_name, u.username, u.photo_url, u.last_seen,
      coalesce(json_agg(json_build_object('unit', b.unit, 'best', b.best, 'total', b.total, 'attempts', b.n))
        filter (where b.unit is not null), '[]') as bests
    from users u
    left join (
      select user_id, unit, max(score) as best, max(total) as total, count(*)::int as n
      from attempts group by user_id, unit
    ) b on b.user_id = u.id
    where ${id}::bigint is null or u.id = ${id}::bigint
    group by u.id
    order by u.last_seen desc`;

  return {
    async upsertUser(u) {
      await init();
      await sql`
        insert into users (id, first_name, last_name, username, photo_url)
        values (${u.id}, ${u.first_name}, ${u.last_name ?? null}, ${u.username ?? null}, ${u.photo_url ?? null})
        on conflict (id) do update set
          first_name = excluded.first_name,
          last_name = excluded.last_name,
          username = excluded.username,
          photo_url = coalesce(excluded.photo_url, users.photo_url),
          last_seen = now()`;
    },
    async addAttempt(userId, a) {
      await init();
      const rows = await sql`
        insert into attempts (user_id, unit, score, total, duration_ms, answers)
        values (${userId}, ${a.unit}, ${a.score}, ${a.total}, ${a.durationMs}, ${JSON.stringify(a.answers)}::jsonb)
        returning *`;
      return toAttempt(rows[0]);
    },
    async userBests(userId) {
      await init();
      const rows = await sql`
        select unit, max(score) as best, max(total) as total, count(*)::int as attempts
        from attempts where user_id = ${userId} group by unit order by unit`;
      return rows.map((r) => ({
        unit: Number(r.unit),
        best: Number(r.best),
        total: Number(r.total),
        attempts: Number(r.attempts),
      }));
    },
    async students() {
      await init();
      return (await studentsQuery(null)).map(toStudent);
    },
    async student(id) {
      await init();
      const [rows, attempts] = await Promise.all([
        studentsQuery(id),
        sql`select * from attempts where user_id = ${id} order by created_at desc limit 300`,
      ]);
      return { student: rows[0] ? toStudent(rows[0]) : null, attempts: attempts.map(toAttempt) };
    },
    async recentAttempts(limit) {
      await init();
      const rows = await sql`
        select user_id, unit, score, total, answers from attempts
        order by created_at desc limit ${limit}`;
      return rows.map((r) => ({
        userId: Number(r.user_id),
        unit: Number(r.unit),
        score: Number(r.score),
        total: Number(r.total),
        answers: (r.answers as AnswerRec[]) ?? [],
      }));
    },
    async getUnlocked() {
      await init();
      const rows = await sql`select value from settings where key = 'unlocked'`;
      return rows[0] ? normalizeUnits(rows[0].value) : [...DEFAULT_UNLOCKED];
    },
    async setUnlocked(units) {
      await init();
      const list = normalizeUnits(units);
      await sql`
        insert into settings (key, value) values ('unlocked', ${JSON.stringify(list)}::jsonb)
        on conflict (key) do update set value = excluded.value, updated_at = now()`;
      return list;
    },
  };
}

/* ---------------- Xotiradagi saqlash (faqat lokal ishlab chiqish uchun) ---------------- */

type Mem = {
  users: Map<number, TgUser & { lastSeen: string }>;
  attempts: (Attempt & { userId: number })[];
  unlocked: number[];
};

function memoryStore(): Store {
  const g = globalThis as unknown as { __vocabMem?: Mem };
  const mem = (g.__vocabMem ??= { users: new Map(), attempts: [], unlocked: [...DEFAULT_UNLOCKED] } as Mem);
  mem.unlocked ??= [...DEFAULT_UNLOCKED]; // eski dev xotirasi uchun

  const bestsOf = (userId: number): UnitBest[] => {
    const map = new Map<number, UnitBest>();
    for (const a of mem.attempts) {
      if (a.userId !== userId) continue;
      const b = map.get(a.unit) ?? { unit: a.unit, best: 0, total: a.total, attempts: 0 };
      b.best = Math.max(b.best, a.score);
      b.total = Math.max(b.total, a.total);
      b.attempts++;
      map.set(a.unit, b);
    }
    return [...map.values()].sort((x, y) => x.unit - y.unit);
  };
  const toStudent = (u: TgUser & { lastSeen: string }): Student => {
    const bests = bestsOf(u.id);
    return {
      id: u.id,
      firstName: u.first_name,
      lastName: u.last_name ?? null,
      username: u.username ?? null,
      photoUrl: u.photo_url ?? null,
      lastSeen: u.lastSeen,
      attempts: bests.reduce((s, b) => s + b.attempts, 0),
      bests,
    };
  };

  return {
    async upsertUser(u) {
      const prev = mem.users.get(u.id);
      mem.users.set(u.id, { ...prev, ...u, photo_url: u.photo_url ?? prev?.photo_url, lastSeen: new Date().toISOString() });
    },
    async addAttempt(userId, a) {
      const row = { ...a, id: mem.attempts.length + 1, userId, createdAt: new Date().toISOString() };
      mem.attempts.push(row);
      return row;
    },
    async userBests(userId) {
      return bestsOf(userId);
    },
    async students() {
      return [...mem.users.values()]
        .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
        .map(toStudent);
    },
    async student(id) {
      const u = mem.users.get(id);
      return {
        student: u ? toStudent(u) : null,
        attempts: mem.attempts.filter((a) => a.userId === id).reverse(),
      };
    },
    async recentAttempts(limit) {
      return mem.attempts.slice(-limit).reverse();
    },
    async getUnlocked() {
      return [...mem.unlocked];
    },
    async setUnlocked(units) {
      mem.unlocked = normalizeUnits(units);
      return [...mem.unlocked];
    },
  };
}

let store: Store | null = null;

export function getStore(): Store {
  if (store) return store;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) return (store = postgresStore(url));
  if (process.env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL sozlanmagan: Vercel → Storage orqali Postgres ulang");
  }
  return (store = memoryStore());
}
