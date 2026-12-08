"use client";

import { BookOpen, Lock, Play } from "lucide-react";
import Link from "next/link";
import { typeLabel, unitColor } from "@/lib/config";
import type { Word } from "@/lib/words";
import { BackLink, SpeakButton, ThemeToggle, TypeChip } from "./ui";

export function UnitScreen({ unit, words }: { unit: number; words: Word[] }) {
  const c = unitColor(unit);
  return (
    <main className="mx-auto w-full max-w-3xl px-4 pt-4 pb-32 sm:px-6 sm:pt-6">
      <header className="flex items-center gap-3">
        <BackLink href="/" />
        <h1 className="flex-1 text-xl font-black">Unit {unit}</h1>
        <ThemeToggle />
      </header>

      <section
        className="relative mt-5 overflow-hidden rounded-[28px] p-5 sm:p-7"
        style={{ background: c.bg, color: c.ink, boxShadow: `0 6px 0 ${c.shade}` }}
      >
        <div aria-hidden className="absolute -top-10 -right-8 size-36 rounded-full bg-white/20" />
        <BookOpen aria-hidden className="animate-float absolute top-5 right-5 size-10 opacity-60 sm:size-12" strokeWidth={2.2} />
        <p className="text-sm font-extrabold tracking-wider uppercase opacity-85">Unit {unit}</p>
        <p className="mt-1 pr-14 text-3xl font-black">{words.length} ta yangi so‘z</p>
        <p className="mt-1 max-w-[17rem] text-sm font-semibold opacity-90 sm:max-w-sm">
          Avval so‘zlarni o‘qib, tinglab chiqing. Tayyor bo‘lsangiz — testni boshlang!
        </p>
      </section>

      <ol className="mt-6 grid gap-3 sm:grid-cols-2">
        {words.map((w, i) => (
          <li key={w.word} className="card animate-slide-up flex items-center gap-3 rounded-3xl p-3 pr-2" style={{ animationDelay: `${i * 25}ms` }}>
            <span
              className="grid size-10 shrink-0 place-items-center rounded-2xl text-sm font-black"
              style={{ background: c.bg, color: c.ink }}
            >
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-lg font-black">{w.word}</span>
                <TypeChip label={typeLabel(w.type)} />
              </div>
              <p className="truncate text-sm font-semibold text-ink-soft">{w.uz}</p>
            </div>
            <SpeakButton text={w.word} />
          </li>
        ))}
      </ol>

      {/* Pastdagi doimiy tugma */}
      <div className="fixed inset-x-0 bottom-0 bg-linear-to-t from-bg via-bg/95 to-transparent px-4 pt-6 pb-safe">
        <div className="mx-auto max-w-3xl">
          <Link
            href={`/unit/${unit}/test`}
            className="btn-3d flex h-15 items-center justify-center gap-2 rounded-3xl bg-mint text-lg font-black text-white"
            style={{ ["--btn-shade" as string]: "#159a6d" }}
          >
            <Play className="size-6 fill-white" strokeWidth={2.5} />
            Testni boshlash
          </Link>
        </div>
      </div>
    </main>
  );
}

export function LockedUnit({ unit }: { unit: number }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-4 pt-4 pb-safe">
      <header className="flex items-center gap-3">
        <BackLink href="/" />
        <span className="flex-1" />
        <ThemeToggle />
      </header>
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="animate-pop grid size-28 place-items-center rounded-[32px] bg-surface-2 text-ink-soft shadow-[0_6px_0_var(--line)]">
          <Lock className="size-14" strokeWidth={2.5} />
        </div>
        <h1 className="mt-6 text-2xl font-black">Unit {unit} hali yopiq</h1>
        <p className="mt-2 font-semibold text-ink-soft">O‘qituvchingiz tez orada bu unitni ochib beradi. Hozircha ochiq unitlarni bajaring!</p>
        <Link
          href="/"
          className="btn-3d mt-8 flex h-14 items-center justify-center rounded-3xl bg-brand px-8 text-lg font-black text-white"
          style={{ ["--btn-shade" as string]: "#1b6fd6" }}
        >
          Unitlarga qaytish
        </Link>
      </div>
    </main>
  );
}
