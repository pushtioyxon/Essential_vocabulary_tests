"use client";

import { BookOpen, GraduationCap, Lock, Star, Trophy } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { TOTAL_UNITS, starsFor, unitColor } from "@/lib/config";
import { ApiError, api } from "@/lib/client";
import type { MeResponse, UnitBest } from "@/lib/types";
import { Stars, ThemeToggle } from "./ui";

const ALL_UNITS = Array.from({ length: TOTAL_UNITS }, (_, i) => i + 1);

export function HomeScreen() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<number[] | null>(null);

  // Sahifaga har qaytganda natijalar va ochiq unitlar yangilanadi
  useEffect(() => {
    let alive = true;
    api<MeResponse>("/api/me")
      .then((d) => alive && (setMe(d), setUnlocked(d.unlocked), setError(null)))
      .catch((e) => {
        if (!alive) return;
        setError(e instanceof ApiError && e.status === 401 ? "telegram" : e.message);
        // Telegramsiz ochilganda ham ochiq unitlar ko'rinsin
        api<{ unlocked: number[] }>("/api/units")
          .then((d) => alive && setUnlocked(d.unlocked))
          .catch(() => {});
      });
    return () => {
      alive = false;
    };
  }, []);

  const open = new Set(unlocked ?? []);
  const openCount = open.size;
  const bests = new Map<number, UnitBest>((me?.bests ?? []).map((b) => [b.unit, b]));
  const openBests = [...bests.values()].filter((b) => open.has(b.unit));
  const totalStars = openBests.reduce((s, b) => s + starsFor(b.best, b.total), 0);
  const doneUnits = openBests.filter((b) => starsFor(b.best, b.total) >= 2).length;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-4 pb-safe sm:px-6 sm:pt-6">
      {/* Yuqori panel */}
      <header className="flex items-center gap-3">
        <div className="grid size-11 place-items-center rounded-2xl bg-brand text-white shadow-[0_4px_0_#1b6fd6]">
          <BookOpen className="size-6" strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="truncate text-lg font-black">Vocabulary</p>
          <p className="truncate text-xs font-bold text-ink-soft">4000 Essential Words · 1-kitob</p>
        </div>
        {me?.isTeacher && (
          <Link
            href="/teacher"
            className="btn-3d flex h-11 items-center gap-2 rounded-2xl bg-mint px-3 text-sm font-extrabold text-white"
            style={{ ["--btn-shade" as string]: "#159a6d" }}
          >
            <GraduationCap className="size-5" strokeWidth={2.5} />
            <span className="hidden sm:inline">O‘qituvchi paneli</span>
          </Link>
        )}
        <ThemeToggle />
      </header>

      {/* Salomlashuv kartasi */}
      <section className="relative mt-5 overflow-hidden rounded-[28px] bg-brand p-5 text-white shadow-[0_6px_0_#1b6fd6] sm:p-7">
        <div aria-hidden className="absolute -top-10 -right-10 size-36 rounded-full bg-sun sm:size-44" />
        <div aria-hidden className="absolute top-20 right-16 size-10 rounded-full bg-white/15 sm:top-24 sm:right-28" />

        <p className="text-sm font-bold text-white/80">Salom{me ? "," : ""}</p>
        <h1 className="mt-0.5 text-3xl font-black sm:text-4xl">{me ? `${me.user.firstName}!` : "Do‘stim!"}</h1>
        <p className="mt-1 max-w-[15rem] text-sm font-semibold text-white/85 sm:text-base">
          Bugun yangi so‘zlarni o‘rganamiz va yulduzchalar yig‘amiz!
        </p>

        <div className="relative mt-5 grid max-w-md grid-cols-2 gap-3">
          <StatPill icon={<Star className="size-5 fill-sun text-sun" />} value={`${totalStars} / ${openCount * 3}`} label="yulduz" />
          <StatPill icon={<Trophy className="size-5 text-sun" strokeWidth={2.5} />} value={`${doneUnits} / ${openCount}`} label="unit bajarildi" />
        </div>
      </section>

      {error === "telegram" && (
        <p className="mt-4 rounded-2xl border-2 border-sun bg-sun/15 p-3 text-sm font-bold">
          Natijalar saqlanishi uchun ilovani Telegram bot orqali oching.
        </p>
      )}
      {error && error !== "telegram" && (
        <p className="mt-4 rounded-2xl border-2 border-coral bg-coral/10 p-3 text-sm font-bold">{error}</p>
      )}

      {/* Unitlar */}
      <div className="mt-7 mb-3 flex items-end justify-between gap-3">
        <h2 className="text-xl font-black sm:text-2xl">Unitlar</h2>
        {unlocked && (
          <p className="text-xs font-bold text-ink-soft sm:text-sm">
            {openCount} ta ochiq{openCount < TOTAL_UNITS ? ` · ${TOTAL_UNITS - openCount} ta tez orada` : ""}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6">
        {unlocked
          ? ALL_UNITS.filter((u) => open.has(u)).map((unit) => (
              <UnitCard key={unit} unit={unit} best={bests.get(unit)} />
            ))
          : Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="aspect-[1/1.05] animate-pulse rounded-[26px] bg-surface-2" />
            ))}
      </div>

      {unlocked && openCount < TOTAL_UNITS && (
        <>
          <div className="mt-9 mb-3 flex items-center gap-2">
            <Lock className="size-4.5 text-ink-soft" strokeWidth={2.75} />
            <h2 className="text-lg font-black text-ink-soft">Tez orada ochiladi</h2>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:grid-cols-12">
            {ALL_UNITS.filter((u) => !open.has(u)).map((unit) => (
              <LockedCard key={unit} unit={unit} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

function StatPill({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/18 px-3 py-2.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/20">{icon}</span>
      <div className="min-w-0 leading-tight">
        <p className="text-lg font-black tabular-nums">{value}</p>
        <p className="truncate text-xs font-bold text-white/85">{label}</p>
      </div>
    </div>
  );
}

function UnitCard({ unit, best }: { unit: number; best?: UnitBest }) {
  const c = unitColor(unit);
  const stars = best ? starsFor(best.best, best.total) : 0;
  return (
    <Link
      href={`/unit/${unit}`}
      className="btn-3d animate-pop relative flex aspect-[1/1.05] flex-col items-center justify-center rounded-[26px] p-3"
      style={{ background: c.bg, color: c.ink, ["--btn-shade" as string]: c.shade, animationDelay: `${unit * 40}ms` }}
    >
      <span aria-hidden className="absolute top-2 left-3 size-5 rounded-full bg-white/25" />
      <span className="text-xs font-extrabold tracking-wider uppercase opacity-85">Unit</span>
      <span className="text-5xl leading-none font-black drop-shadow-[0_2px_0_rgba(0,0,0,0.12)]">{unit}</span>
      <span className="mt-2 rounded-full bg-white/90 px-2 py-1 dark:bg-white/95">
        <Stars count={stars} size={16} onLight />
      </span>
      <span className="mt-1.5 h-4 text-xs font-extrabold opacity-90">
        {best ? `${best.best}/${best.total}` : "Boshlash"}
      </span>
    </Link>
  );
}

function LockedCard({ unit }: { unit: number }) {
  return (
    <div
      aria-disabled
      aria-label={`Unit ${unit} — yopiq`}
      className="relative grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-line bg-surface-2/60 text-ink-soft"
    >
      <span className="text-xl font-black opacity-60">{unit}</span>
      <Lock className="absolute right-1.5 bottom-1.5 size-3.5 opacity-60" strokeWidth={3} />
    </div>
  );
}
