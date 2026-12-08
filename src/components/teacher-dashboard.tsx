"use client";

import {
  Activity,
  ClipboardCheck,
  Clock,
  GraduationCap,
  KeyRound,
  Lock,
  LockOpen,
  LogOut,
  RefreshCw,
  Search,
  Target,
  TriangleAlert,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TOTAL_UNITS, pct, starsFor, unitColor } from "@/lib/config";
import { ApiError, api, formatDuration, inTelegram, tg, timeAgo } from "@/lib/client";
import type { Overview, Student, StudentDetail, UnitBest } from "@/lib/types";
import { BackLink, Stars, ThemeToggle } from "./ui";

type Data = Overview & { viaPassword: boolean };
const ALL_UNITS = Array.from({ length: TOTAL_UNITS }, (_, i) => i + 1);

/* ---------- yordamchilar ---------- */

function tone(p: number) {
  if (p >= 90) return { bg: "#22c38e", ink: "#ffffff" };
  if (p >= 70) return { bg: "#3ba8ff", ink: "#ffffff" };
  if (p >= 40) return { bg: "#ffc23d", ink: "#3b2a00" };
  return { bg: "#ff6b6b", ink: "#ffffff" };
}

const fullName = (s: Student) => [s.firstName, s.lastName].filter(Boolean).join(" ");

function avgOf(bests: UnitBest[]) {
  return bests.length ? Math.round(bests.reduce((s, b) => s + pct(b.best, b.total), 0) / bests.length) : null;
}

function ScorePill({ best }: { best?: UnitBest }) {
  if (!best) return <span className="text-ink-soft/60">—</span>;
  const p = pct(best.best, best.total);
  const t = tone(p);
  return (
    <span
      className="inline-flex min-w-12 justify-center rounded-full px-2 py-1 text-xs font-black tabular-nums"
      style={{ background: t.bg, color: t.ink }}
      title={`${best.best}/${best.total} · ${best.attempts} ta urinish`}
    >
      {p}%
    </span>
  );
}

const AVATAR_COLORS = ["#ff6b6b", "#ff9a3c", "#22c38e", "#3ba8ff", "#17b3a8", "#f25f8b"];

function Avatar({ s, size = 40 }: { s: Student; size?: number }) {
  if (s.photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- Telegram rasmlari tashqi manzilda
    return <img src={s.photoUrl} alt="" width={size} height={size} className="shrink-0 rounded-2xl object-cover" style={{ width: size, height: size }} />;
  }
  const initials = (s.firstName[0] ?? "?") + (s.lastName?.[0] ?? "");
  return (
    <span
      className="grid shrink-0 place-items-center rounded-2xl font-black text-white"
      style={{ width: size, height: size, background: AVATAR_COLORS[s.id % AVATAR_COLORS.length], fontSize: size * 0.38 }}
    >
      {initials.toUpperCase()}
    </span>
  );
}

/* ---------- asosiy komponent ---------- */

export function TeacherDashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [state, setState] = useState<"loading" | "login" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);

  const load = useCallback(async () => {
    setRefreshing(true);
    try {
      setData(await api<Data>("/api/teacher/overview"));
      setState("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("login");
      else {
        setError(e instanceof Error ? e.message : "Xatolik");
        setState("error");
      }
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- dastlabki yuklash
    void load();
  }, [load]);

  async function logout() {
    await api("/api/teacher/login", { method: "DELETE" }).catch(() => {});
    setData(null);
    setState("login");
  }

  if (state === "loading") {
    return (
      <div className="grid flex-1 place-items-center">
        <RefreshCw className="size-8 animate-spin text-brand" strokeWidth={2.5} />
      </div>
    );
  }
  if (state === "login") return <Login onSuccess={load} />;
  if (state === "error" || !data) {
    return (
      <div className="grid flex-1 place-items-center p-6 text-center">
        <div>
          <TriangleAlert className="mx-auto size-12 text-coral" strokeWidth={2.5} />
          <p className="mt-3 font-black">{error}</p>
          <button type="button" onClick={load} className="mt-4 rounded-2xl bg-brand px-5 py-3 font-black text-white">
            Qayta urinish
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 pt-4 pb-10 sm:px-6 sm:pt-6 lg:px-8">
      <header className="flex items-center gap-3">
        <BackLink href="/" />
        <div className="grid size-11 place-items-center rounded-2xl bg-mint text-white shadow-[0_4px_0_#159a6d]">
          <GraduationCap className="size-6" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="truncate text-lg font-black sm:text-xl">O‘qituvchi paneli</h1>
          <p className="truncate text-xs font-bold text-ink-soft">1-kitob · {data.unlocked.length} ta ochiq unit</p>
        </div>
        <IconButton label="Yangilash" onClick={load}>
          <RefreshCw className={`size-5 ${refreshing ? "animate-spin" : ""}`} strokeWidth={2.5} />
        </IconButton>
        {data.viaPassword && (
          <IconButton label="Chiqish" onClick={logout}>
            <LogOut className="size-5" strokeWidth={2.5} />
          </IconButton>
        )}
        <ThemeToggle />
      </header>

      <section className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Kpi icon={<Users />} color="#2d8cff" label="O‘quvchilar" value={data.totals.students} />
        <Kpi icon={<ClipboardCheck />} color="#3ba8ff" label="Topshirilgan testlar" value={data.totals.attempts} />
        <Kpi icon={<Target />} color="#22c38e" label="O‘rtacha natija" value={`${data.totals.avgPct}%`} />
        <Kpi icon={<Activity />} color="#ff9a3c" label="So‘nggi 24 soatda faol" value={data.totals.activeToday} />
      </section>

      <UnitManager unlocked={data.unlocked} onChange={load} />

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
        <StudentsTable units={data.unlocked} students={data.students} selected={selected} onSelect={setSelected} />
        <aside className="lg:sticky lg:top-6">
          {selected !== null ? (
            <StudentPanel key={selected} id={selected} units={data.unlocked} onClose={() => setSelected(null)} />
          ) : (
            <UnitStats data={data} />
          )}
        </aside>
      </div>
    </main>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="btn-3d grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-ink"
      style={{ ["--btn-shade" as string]: "var(--line)" }}
    >
      {children}
    </button>
  );
}

function Kpi({ icon, color, label, value }: { icon: React.ReactElement; color: string; label: string; value: number | string }) {
  return (
    <div className="card flex items-center gap-3 rounded-3xl p-4">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl text-white [&>svg]:size-6" style={{ background: color }}>
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-black tabular-nums sm:text-3xl">{value}</p>
        <p className="truncate text-xs font-bold text-ink-soft sm:text-sm">{label}</p>
      </div>
    </div>
  );
}

/* ---------- o'quvchilar jadvali ---------- */

function StudentsTable({
  units,
  students,
  selected,
  onSelect,
}: {
  units: number[];
  students: Student[];
  selected: number | null;
  onSelect: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => !q || `${fullName(s)} ${s.username ?? ""}`.toLowerCase().includes(q));
  }, [students, query]);

  return (
    <section className="card overflow-hidden rounded-3xl">
      <div className="flex flex-wrap items-center gap-3 border-b-2 border-line p-4">
        <h2 className="flex-1 text-lg font-black">O‘quvchilar</h2>
        <label className="flex h-11 w-full items-center gap-2 rounded-2xl bg-surface-2 px-3 sm:w-64">
          <Search className="size-4.5 text-ink-soft" strokeWidth={2.5} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ism bo‘yicha qidirish"
            className="min-w-0 flex-1 bg-transparent text-sm font-bold outline-none placeholder:text-ink-soft"
          />
        </label>
      </div>

      {students.length === 0 ? (
        <div className="p-10 text-center">
          <Users className="mx-auto size-12 text-ink-soft" strokeWidth={2} />
          <p className="mt-3 font-black">Hali o‘quvchilar yo‘q</p>
          <p className="mt-1 text-sm font-semibold text-ink-soft">O‘quvchilar botni ochib, test ishlaganda shu yerda ko‘rinadi.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="text-left text-xs font-extrabold tracking-wide text-ink-soft uppercase">
                <th className="px-4 py-3">O‘quvchi</th>
                {units.map((u) => (
                  <th key={u} className="px-1 py-3 text-center">
                    <span className="inline-flex items-center gap-1">
                      <span className="size-2 rounded-full" style={{ background: unitColor(u).bg }} />U{u}
                    </span>
                  </th>
                ))}
                <th className="px-2 py-3 text-center">O‘rtacha</th>
                <th className="px-2 py-3 text-center">Testlar</th>
                <th className="px-4 py-3 text-right">Faollik</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const bests = new Map(s.bests.map((b) => [b.unit, b]));
                const avg = avgOf(s.bests.filter((b) => units.includes(b.unit)));
                const active = selected === s.id;
                return (
                  <tr
                    key={s.id}
                    onClick={() => onSelect(s.id)}
                    className={`cursor-pointer border-t-2 border-line transition-colors ${active ? "bg-brand/10" : "hover:bg-surface-2/60"}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar s={s} />
                        <div className="min-w-0">
                          <p className="truncate font-black">{fullName(s)}</p>
                          {s.username && <p className="truncate text-xs font-bold text-ink-soft">@{s.username}</p>}
                        </div>
                      </div>
                    </td>
                    {units.map((u) => (
                      <td key={u} className="px-1 py-3 text-center">
                        <ScorePill best={bests.get(u)} />
                      </td>
                    ))}
                    <td className="px-2 py-3 text-center font-black tabular-nums">{avg === null ? "—" : `${avg}%`}</td>
                    <td className="px-2 py-3 text-center font-bold tabular-nums">{s.attempts}</td>
                    <td className="px-4 py-3 text-right text-xs font-bold whitespace-nowrap text-ink-soft">{timeAgo(s.lastSeen)}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={units.length + 4} className="p-6 text-center font-bold text-ink-soft">
                    Hech kim topilmadi
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap gap-x-4 gap-y-2 border-t-2 border-line px-4 py-3 text-xs font-bold text-ink-soft">
        {[
          ["90%+", 95],
          ["70–89%", 80],
          ["40–69%", 50],
          ["40% dan past", 10],
        ].map(([label, p]) => (
          <span key={label} className="inline-flex items-center gap-1.5">
            <span className="size-3 rounded-full" style={{ background: tone(p as number).bg }} />
            {label}
          </span>
        ))}
        <span className="ml-auto">Eng yaxshi natija ko‘rsatilgan · qatorni bosing</span>
      </div>
    </section>
  );
}

/* ---------- unitlarni ochish / yopish ---------- */

function UnitManager({ unlocked, onChange }: { unlocked: number[]; onChange: () => Promise<void> }) {
  const [open, setOpen] = useState(() => new Set(unlocked));
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");

  async function toggle(unit: number) {
    if (busy !== null) return;
    const next = new Set(open);
    if (next.has(unit)) next.delete(unit);
    else next.add(unit);
    setBusy(unit);
    setError("");
    try {
      const d = await api<{ unlocked: number[] }>("/api/teacher/units", {
        method: "PUT",
        body: JSON.stringify({ unlocked: [...next] }),
      });
      setOpen(new Set(d.unlocked));
      await onChange();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Saqlanmadi");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section className="card mt-6 rounded-3xl p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-black">Unitlarni ochish</h2>
        <p className="text-xs font-bold text-ink-soft">
          Unitni bosing: ochiq ↔ yopiq · {open.size} / {TOTAL_UNITS} ochiq
        </p>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2 sm:grid-cols-10 lg:grid-cols-15">
        {ALL_UNITS.map((u) => {
          const isOpen = open.has(u);
          const c = unitColor(u);
          return (
            <button
              key={u}
              type="button"
              onClick={() => toggle(u)}
              disabled={busy !== null}
              aria-pressed={isOpen}
              aria-label={`Unit ${u} — ${isOpen ? "ochiq, yopish" : "yopiq, ochish"}`}
              title={isOpen ? "Yopish" : "Ochish"}
              className={`relative grid aspect-square place-items-center rounded-2xl text-lg font-black transition-transform active:scale-95 disabled:cursor-wait ${
                isOpen ? "" : "border-2 border-dashed border-line bg-surface-2/60 text-ink-soft"
              } ${busy === u ? "animate-pulse" : ""}`}
              style={isOpen ? { background: c.bg, color: c.ink } : undefined}
            >
              {u}
              {isOpen ? (
                <LockOpen className="absolute right-1 bottom-1 size-3.5 opacity-80" strokeWidth={3} />
              ) : (
                <Lock className="absolute right-1 bottom-1 size-3.5 opacity-60" strokeWidth={3} />
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-sm font-bold text-coral">{error}</p>}
    </section>
  );
}

/* ---------- unitlar statistikasi ---------- */

function UnitStats({ data }: { data: Data }) {
  return (
    <section className="card rounded-3xl p-4">
      <h2 className="text-lg font-black">Unitlar bo‘yicha</h2>
      <p className="text-xs font-bold text-ink-soft">O‘rtacha natija va eng ko‘p xato qilinadigan so‘zlar</p>
      <ul className="mt-4 grid gap-3">
        {data.units.map((u) => {
          const c = unitColor(u.unit);
          return (
            <li key={u.unit} className="rounded-2xl bg-surface-2/70 p-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-black" style={{ background: c.bg, color: c.ink }}>
                  {u.unit}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-black">Unit {u.unit}</p>
                    <p className="text-sm font-black tabular-nums">{u.attempts ? `${u.avgPct}%` : "—"}</p>
                  </div>
                  <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface">
                    <div className="h-full rounded-full" style={{ width: `${u.avgPct}%`, background: c.bg }} />
                  </div>
                  <p className="mt-1 text-xs font-bold text-ink-soft">
                    {u.students} o‘quvchi · {u.attempts} ta test
                  </p>
                </div>
              </div>
              {u.hardest.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {u.hardest.map((w) => (
                    <span
                      key={w.word}
                      title={`${w.seen} tadan ${w.wrong} marta xato`}
                      className="rounded-full bg-coral/15 px-2 py-0.5 text-xs font-extrabold text-coral-dark dark:text-coral"
                    >
                      {w.word} · {Math.round((w.wrong / w.seen) * 100)}%
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ---------- bitta o'quvchi ---------- */

function StudentPanel({ id, units, onClose }: { id: number; units: number[]; onClose: () => void }) {
  const [detail, setDetail] = useState<StudentDetail | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    api<StudentDetail>(`/api/teacher/students/${id}`)
      .then((d) => alive && setDetail(d))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [id]);

  const weak = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of detail?.attempts ?? []) for (const ans of a.answers) if (!ans.ok) m.set(ans.word, (m.get(ans.word) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [detail]);

  return (
    <section className="card animate-slide-up rounded-3xl p-4">
      <div className="flex items-start gap-3">
        {detail ? <Avatar s={detail.student} size={52} /> : <span className="size-13 rounded-2xl bg-surface-2" />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-black">{detail ? fullName(detail.student) : "…"}</p>
          {detail?.student.username && <p className="text-xs font-bold text-ink-soft">@{detail.student.username}</p>}
          {detail && <p className="text-xs font-bold text-ink-soft">Oxirgi faollik: {timeAgo(detail.student.lastSeen)}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label="Yopish" className="grid size-9 place-items-center rounded-xl bg-surface-2">
          <X className="size-4.5" strokeWidth={3} />
        </button>
      </div>

      {error && <p className="mt-4 font-bold text-coral">{error}</p>}
      {!detail && !error && <RefreshCw className="mx-auto my-8 size-6 animate-spin text-brand" />}

      {detail && (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {units.map((u) => {
              const b = detail.student.bests.find((x) => x.unit === u);
              const c = unitColor(u);
              return (
                <div key={u} className="rounded-2xl p-2 text-center" style={{ background: `${c.bg}22` }}>
                  <p className="text-xs font-black" style={{ color: c.shade }}>
                    Unit {u}
                  </p>
                  <p className="text-lg font-black tabular-nums">{b ? `${b.best}/${b.total}` : "—"}</p>
                  <Stars count={b ? starsFor(b.best, b.total) : 0} size={13} />
                </div>
              );
            })}
          </div>

          {weak.length > 0 && (
            <>
              <h3 className="mt-5 text-sm font-black">Ko‘p xato qilgan so‘zlari</h3>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {weak.map(([word, n]) => (
                  <span key={word} className="rounded-full bg-coral/15 px-2.5 py-1 text-xs font-extrabold text-coral-dark dark:text-coral">
                    {word} ×{n}
                  </span>
                ))}
              </div>
            </>
          )}

          <h3 className="mt-5 text-sm font-black">Urinishlar ({detail.attempts.length})</h3>
          <ul className="mt-2 grid max-h-96 gap-2 overflow-y-auto pr-1">
            {detail.attempts.map((a) => {
              const c = unitColor(a.unit);
              return (
                <li key={a.id} className="flex items-center gap-3 rounded-2xl bg-surface-2/70 p-2.5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-black" style={{ background: c.bg, color: c.ink }}>
                    U{a.unit}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-black tabular-nums">
                        {a.score}/{a.total}
                      </p>
                      <Stars count={starsFor(a.score, a.total)} size={13} />
                    </div>
                    <p className="flex items-center gap-1 text-xs font-bold text-ink-soft">
                      <Clock className="size-3" strokeWidth={2.75} />
                      {formatDuration(a.durationMs)} · {timeAgo(a.createdAt)}
                    </p>
                  </div>
                  <ScorePill best={{ unit: a.unit, best: a.score, total: a.total, attempts: 1 }} />
                </li>
              );
            })}
            {detail.attempts.length === 0 && <p className="text-sm font-bold text-ink-soft">Hali test ishlamagan</p>}
          </ul>
        </>
      )}
    </section>
  );
}

/* ---------- kirish ---------- */

function Login({ onSuccess }: { onSuccess: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [tgId, setTgId] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Telegram ma'lumoti faqat brauzerda
    if (inTelegram()) setTgId(tg()?.initDataUnsafe.user?.id ?? null);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/teacher/login", { method: "POST", body: JSON.stringify({ password }) });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Xatolik");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-safe">
      <header className="flex items-center gap-3">
        <BackLink href="/" />
        <span className="flex-1" />
        <ThemeToggle />
      </header>
      <div className="flex flex-1 flex-col justify-center py-10">
        <div className="animate-pop mx-auto grid size-24 place-items-center rounded-[30px] bg-mint text-white shadow-[0_6px_0_#159a6d]">
          <GraduationCap className="size-12" strokeWidth={2.2} />
        </div>
        <h1 className="mt-6 text-center text-2xl font-black">O‘qituvchi paneli</h1>
        <p className="mt-1 text-center font-semibold text-ink-soft">O‘quvchilar natijalarini ko‘rish uchun kiring</p>

        {tgId !== null && (
          <p className="mt-5 rounded-2xl border-2 border-sun bg-sun/15 p-3 text-sm font-bold">
            Telegram ID: <span className="font-black tabular-nums">{tgId}</span> — admin ro‘yxatida yo‘q. Uni{" "}
            <code className="font-black">ADMIN_IDS</code> ga qo‘shing yoki parol bilan kiring.
          </p>
        )}

        <form onSubmit={submit} className="card mt-6 rounded-3xl p-4">
          <label className="flex h-14 items-center gap-3 rounded-2xl bg-surface-2 px-4">
            <KeyRound className="size-5 text-ink-soft" strokeWidth={2.5} />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Parol"
              autoComplete="current-password"
              className="min-w-0 flex-1 bg-transparent text-lg font-bold outline-none placeholder:text-ink-soft"
            />
          </label>
          {error && <p className="mt-3 text-sm font-bold text-coral">{error}</p>}
          <button
            type="submit"
            disabled={busy || !password}
            className="btn-3d mt-4 h-14 w-full rounded-2xl bg-brand text-lg font-black text-white disabled:opacity-60"
            style={{ ["--btn-shade" as string]: "#1b6fd6" }}
          >
            {busy ? "Tekshirilmoqda…" : "Kirish"}
          </button>
        </form>
      </div>
    </main>
  );
}
