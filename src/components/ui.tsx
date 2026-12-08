"use client";

import { ArrowLeft, Moon, Star, Sun, Volume2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { canSpeak, speak } from "@/lib/client";
import { useTelegramBack, useTheme } from "./providers";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? "Kunduzgi mavzu" : "Tungi mavzu"}
      title={dark ? "Kunduzgi mavzu" : "Tungi mavzu"}
      className="btn-3d grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-ink"
      style={{ ["--btn-shade" as string]: "var(--line)" }}
    >
      {dark ? <Sun className="size-5 text-sun" strokeWidth={2.5} /> : <Moon className="size-5 text-brand" strokeWidth={2.5} />}
    </button>
  );
}

export function BackLink({ href, label = "Orqaga" }: { href: string; label?: string }) {
  useTelegramBack(href);
  return (
    <Link
      href={href}
      aria-label={label}
      className="btn-3d grid size-11 shrink-0 place-items-center rounded-2xl bg-surface text-ink"
      style={{ ["--btn-shade" as string]: "var(--line)" }}
    >
      <ArrowLeft className="size-5" strokeWidth={2.75} />
    </Link>
  );
}

export function Stars({
  count,
  size = 18,
  className = "",
  onLight = false,
}: {
  count: number;
  size?: number;
  className?: string;
  /** Har doim oq fon ustida turadi (masalan unit kartasidagi oq "pill") */
  onLight?: boolean;
}) {
  const empty = onLight
    ? "fill-black/10 text-black/20"
    : "fill-black/10 text-black/15 dark:fill-white/15 dark:text-white/20";
  return (
    <span className={`inline-flex items-center gap-0.5 ${className}`} aria-label={`${count} ta yulduz`}>
      {[0, 1, 2].map((i) => (
        <Star
          key={i}
          width={size}
          height={size}
          strokeWidth={2.5}
          className={i < count ? "fill-sun text-sun-dark" : empty}
        />
      ))}
    </span>
  );
}

export function SpeakButton({ text, className = "" }: { text: string; className?: string }) {
  const [ok, setOk] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- faqat brauzerda tekshiriladi
  useEffect(() => setOk(canSpeak()), []);
  if (!ok) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        speak(text);
      }}
      aria-label={`${text} so‘zini tinglash`}
      className={`grid size-10 shrink-0 place-items-center rounded-full bg-sky/15 text-sky-dark transition active:scale-90 dark:text-sky ${className}`}
    >
      <Volume2 className="size-5" strokeWidth={2.5} />
    </button>
  );
}

export function TypeChip({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-brand/12 px-2.5 py-0.5 text-xs font-extrabold text-brand-dark dark:bg-brand/25 dark:text-[#a9cdff]">
      {label}
    </span>
  );
}
