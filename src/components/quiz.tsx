"use client";

import { Check, CircleAlert, House, PartyPopper, RotateCcw, Sparkles, ThumbsUp, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { starsFor, typeLabel, unitColor } from "@/lib/config";
import { api, haptic, shuffle } from "@/lib/client";
import type { Dir } from "@/lib/types";
import type { Word } from "@/lib/words";
import { useTelegramBack } from "./providers";
import { SpeakButton, Stars, ThemeToggle, TypeChip } from "./ui";

type Question = { i: number; dir: Dir; word: string; type: string; prompt: string; answer: string; options: string[] };
type Given = { i: number; dir: Dir; choice: string; ok: boolean };

const LETTERS = ["A", "B", "C", "D"];

function buildQuestions(words: Word[]): Question[] {
  return shuffle(words.map((_, i) => i)).map((i) => {
    const w = words[i];
    const dir: Dir = Math.random() < 0.6 ? "eu" : "ue";
    const field = (x: Word) => (dir === "eu" ? x.uz : x.word);
    const answer = field(w);
    const distractors = shuffle(
      [...new Set(words.filter((_, j) => j !== i).map(field))].filter((o) => o !== answer),
    ).slice(0, 3);
    return {
      i,
      dir,
      word: w.word,
      type: w.type,
      prompt: dir === "eu" ? w.word : w.uz,
      answer,
      options: shuffle([answer, ...distractors]),
    };
  });
}

export function Quiz({ unit, words }: { unit: number; words: Word[] }) {
  useTelegramBack(`/unit/${unit}`);
  const c = unitColor(unit);

  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [given, setGiven] = useState<Given[]>([]);
  const [phase, setPhase] = useState<"play" | "saving" | "done">("play");
  const [saveError, setSaveError] = useState<string | null>(null);
  const startedAt = useRef(0);

  const restart = useCallback(() => {
    setQuestions(buildQuestions(words));
    setIdx(0);
    setPicked(null);
    setGiven([]);
    setPhase("play");
    setSaveError(null);
    startedAt.current = Date.now();
  }, [words]);

  // Savollar faqat brauzerda aralashtiriladi (server bilan mos kelmaslik bo'lmasligi uchun).
  // Sahifaga qaytilganda test har safar yangidan boshlanadi.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- tasodifiy savollar faqat brauzerda
    restart();
  }, [restart]);

  const save = useCallback(
    async (answers: Given[]) => {
      setPhase("saving");
      try {
        await api("/api/attempts", {
          method: "POST",
          body: JSON.stringify({
            unit,
            durationMs: Date.now() - startedAt.current,
            answers: answers.map(({ i, dir, choice }) => ({ i, dir, choice })),
          }),
        });
        setSaveError(null);
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : "Natija saqlanmadi");
      }
      setPhase("done");
    },
    [unit],
  );

  const next = useCallback(() => {
    if (!questions) return;
    if (idx + 1 < questions.length) {
      setIdx(idx + 1);
      setPicked(null);
    } else {
      void save(given);
    }
  }, [questions, idx, given, save]);

  const q = questions?.[idx];
  const isRight = picked !== null && picked === q?.answer;

  // To'g'ri javobdan keyin avtomatik keyingi savolga o'tadi
  useEffect(() => {
    if (!isRight) return;
    const t = setTimeout(next, 850);
    return () => clearTimeout(t);
  }, [isRight, next]);

  function pick(option: string) {
    if (!q || picked !== null) return;
    const ok = option === q.answer;
    setPicked(option);
    setGiven((g) => [...g, { i: q.i, dir: q.dir, choice: option, ok }]);
    haptic(ok ? "success" : "error");
  }

  if (phase !== "play" && questions) {
    return (
      <Result
        unit={unit}
        given={given}
        words={words}
        saving={phase === "saving"}
        saveError={saveError}
        onRetrySave={() => save(given)}
        onRestart={restart}
      />
    );
  }

  const progress = questions ? (idx + (picked ? 1 : 0)) / questions.length : 0;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 pt-4 sm:px-6 sm:pt-6">
      <header className="flex items-center gap-3">
        <Link
          href={`/unit/${unit}`}
          aria-label="Testdan chiqish"
          className="btn-3d grid size-11 shrink-0 place-items-center rounded-2xl bg-surface"
          style={{ ["--btn-shade" as string]: "var(--line)" }}
        >
          <X className="size-5" strokeWidth={3} />
        </Link>
        <div className="h-4 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(progress * 100)}>
          <div
            className="relative h-full rounded-full transition-[width] duration-500"
            style={{ width: `${Math.max(progress * 100, 4)}%`, background: c.bg }}
          >
            <span className="absolute inset-x-2 top-1 h-1 rounded-full bg-white/35" />
          </div>
        </div>
        <span className="w-12 text-right text-sm font-black tabular-nums">
          {questions ? `${idx + 1}/${questions.length}` : ""}
        </span>
        <ThemeToggle />
      </header>

      {q && (
        <div key={idx} className="flex flex-1 flex-col">
          {/* Savol kartasi */}
          <section className="animate-pop card mt-6 flex flex-col items-center rounded-[28px] px-5 py-7 text-center sm:py-10">
            <p className="text-sm font-extrabold text-ink-soft">
              {q.dir === "eu" ? "Bu so‘zning tarjimasini toping" : "Inglizchasini toping"}
            </p>
            <div className="mt-3 flex items-center gap-3">
              <h1 className={`font-black wrap-break-word ${q.dir === "eu" ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl"}`}>
                {q.prompt}
              </h1>
              {q.dir === "eu" && <SpeakButton text={q.word} />}
            </div>
            <div className="mt-3">
              <TypeChip label={typeLabel(q.type)} />
            </div>
          </section>

          {/* Javob variantlari */}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {q.options.map((opt, n) => {
              const state =
                picked === null ? "idle" : opt === q.answer ? "right" : opt === picked ? "wrong" : "dim";
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => pick(opt)}
                  disabled={picked !== null}
                  className={`btn-3d flex min-h-16 items-center gap-3 rounded-3xl border-2 p-3 text-left text-base font-extrabold transition-opacity sm:text-lg ${
                    state === "right"
                      ? "border-mint-dark bg-mint text-white"
                      : state === "wrong"
                        ? "animate-shake border-coral-dark bg-coral text-white"
                        : "border-line bg-surface text-ink"
                  } ${state === "dim" ? "opacity-45" : ""}`}
                  style={{
                    ["--btn-shade" as string]:
                      state === "right" ? "#159a6d" : state === "wrong" ? "#d94848" : "var(--line)",
                  }}
                >
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl text-sm font-black ${
                      state === "right" || state === "wrong" ? "bg-white/25" : "bg-surface-2 text-ink-soft"
                    }`}
                  >
                    {state === "right" ? (
                      <Check className="size-5" strokeWidth={3.5} />
                    ) : state === "wrong" ? (
                      <X className="size-5" strokeWidth={3.5} />
                    ) : (
                      LETTERS[n]
                    )}
                  </span>
                  <span className="min-w-0 flex-1">{opt}</span>
                </button>
              );
            })}
          </div>

          <div className="flex-1" />

          {/* Javobdan keyingi panel */}
          <div className="sticky bottom-0 -mx-4 mt-6 px-4 pb-safe sm:-mx-6 sm:px-6">
            {picked !== null &&
              (isRight ? (
                <div className="animate-slide-up flex items-center gap-3 rounded-3xl bg-mint/15 p-4 text-mint-dark dark:text-mint">
                  <span className="grid size-11 place-items-center rounded-full bg-mint text-white">
                    <ThumbsUp className="size-6" strokeWidth={2.5} />
                  </span>
                  <p className="text-xl font-black">To‘g‘ri! Barakalla!</p>
                </div>
              ) : (
                <div className="animate-slide-up rounded-3xl bg-coral/12 p-4">
                  <p className="text-sm font-extrabold text-coral-dark dark:text-coral">To‘g‘ri javob:</p>
                  <p className="mt-0.5 text-lg font-black">{q.answer}</p>
                  <button
                    type="button"
                    onClick={next}
                    autoFocus
                    className="btn-3d mt-3 h-14 w-full rounded-2xl bg-coral text-lg font-black text-white"
                    style={{ ["--btn-shade" as string]: "#d94848" }}
                  >
                    Davom etish
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}
    </main>
  );
}

const CHEERS = [
  { title: "Yana urinib ko‘ramiz!", text: "So‘zlarni yana bir bor o‘qib chiqing — keyingi safar albatta chiqadi!" },
  { title: "Yaxshi harakat!", text: "Siz o‘rganyapsiz! Yana bir marta ishlasangiz, yulduzlar ko‘payadi." },
  { title: "Juda yaxshi!", text: "Ajoyib natija! Bir oz mashq qilsangiz — uchta yulduz sizniki." },
  { title: "Ajoyib! Super!", text: "Siz haqiqiy chempionsiz! Barcha yulduzlarni yig‘dingiz." },
];

function Result({
  unit,
  given,
  words,
  saving,
  saveError,
  onRetrySave,
  onRestart,
}: {
  unit: number;
  given: Given[];
  words: Word[];
  saving: boolean;
  saveError: string | null;
  onRetrySave: () => void;
  onRestart: () => void;
}) {
  const score = given.filter((g) => g.ok).length;
  const total = words.length;
  const stars = starsFor(score, total);
  const cheer = CHEERS[stars];
  const mistakes = given.filter((g) => !g.ok).map((g) => words[g.i]);

  return (
    <main className="relative mx-auto w-full max-w-2xl px-4 pt-8 pb-safe sm:px-6">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>
      <section className="flex flex-col items-center text-center">
        <div className="animate-pop relative grid size-32 place-items-center rounded-[36px] bg-sun text-[#3b2a00] shadow-[0_6px_0_#d69b0b]">
          {stars >= 2 ? <PartyPopper className="size-16" strokeWidth={2.2} /> : <Sparkles className="size-16" strokeWidth={2.2} />}
        </div>
        <Stars count={stars} size={44} className="animate-pop mt-6 gap-2 [animation-delay:150ms]" />
        <h1 className="mt-4 text-3xl font-black">{cheer.title}</h1>
        <p className="mt-1 max-w-sm font-semibold text-ink-soft">{cheer.text}</p>

        <div className="card mt-6 flex w-full max-w-sm items-center justify-around rounded-3xl p-4">
          <div>
            <p className="text-3xl font-black text-mint-dark dark:text-mint">{score}</p>
            <p className="text-xs font-extrabold text-ink-soft">to‘g‘ri</p>
          </div>
          <div className="h-10 w-0.5 rounded bg-line" />
          <div>
            <p className="text-3xl font-black text-coral-dark dark:text-coral">{total - score}</p>
            <p className="text-xs font-extrabold text-ink-soft">xato</p>
          </div>
          <div className="h-10 w-0.5 rounded bg-line" />
          <div>
            <p className="text-3xl font-black">{Math.round((score / total) * 100)}%</p>
            <p className="text-xs font-extrabold text-ink-soft">natija</p>
          </div>
        </div>

        {saving && <p className="mt-4 text-sm font-bold text-ink-soft">Natija saqlanmoqda…</p>}
        {saveError && (
          <div className="mt-4 flex w-full max-w-sm items-center gap-3 rounded-2xl border-2 border-coral bg-coral/10 p-3 text-left">
            <CircleAlert className="size-6 shrink-0 text-coral" strokeWidth={2.5} />
            <p className="flex-1 text-sm font-bold">{saveError}</p>
            <button type="button" onClick={onRetrySave} className="rounded-xl bg-coral px-3 py-2 text-sm font-black text-white">
              Qayta
            </button>
          </div>
        )}

        <div className="mt-6 grid w-full max-w-sm gap-3">
          <button
            type="button"
            onClick={onRestart}
            disabled={saving}
            className="btn-3d flex h-14 items-center justify-center gap-2 rounded-3xl bg-mint text-lg font-black text-white disabled:opacity-60"
            style={{ ["--btn-shade" as string]: "#159a6d" }}
          >
            <RotateCcw className="size-5" strokeWidth={3} />
            Qayta ishlash
          </button>
          <Link
            href="/"
            className="btn-3d flex h-14 items-center justify-center gap-2 rounded-3xl bg-surface text-lg font-black text-ink"
            style={{ ["--btn-shade" as string]: "var(--line)" }}
          >
            <House className="size-5" strokeWidth={2.75} />
            Unitlarga qaytish
          </Link>
        </div>
      </section>

      {mistakes.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-black">Takrorlash kerak bo‘lgan so‘zlar</h2>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {mistakes.map((w) => (
              <li key={w.word} className="card flex items-center gap-3 rounded-2xl p-3">
                <span className="h-9 w-1.5 rounded-full" style={{ background: unitColor(unit).bg }} />
                <div className="min-w-0 flex-1">
                  <p className="font-black">{w.word}</p>
                  <p className="truncate text-sm font-semibold text-ink-soft">{w.uz}</p>
                </div>
                <SpeakButton text={w.word} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
