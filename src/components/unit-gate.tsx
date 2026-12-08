"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { PageSkeleton } from "./skeleton";
import { LockedUnit } from "./unit-screen";

/**
 * Unit ochiqligini so'rov paytida tekshiradi: ochiq unitlarni o'qituvchi
 * panel orqali o'zgartiradi, shuning uchun build vaqtida bilib bo'lmaydi.
 */
export function UnitGate({ unit, children }: { unit: number; children: React.ReactNode }) {
  const [state, setState] = useState<"loading" | "open" | "locked" | "error">("loading");

  useEffect(() => {
    let alive = true;
    api<{ unlocked: number[] }>("/api/units")
      .then((d) => alive && setState(d.unlocked.includes(unit) ? "open" : "locked"))
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, [unit]);

  if (state === "loading") return <PageSkeleton />;
  if (state === "locked") return <LockedUnit unit={unit} />;
  if (state === "error") {
    return (
      <p className="m-6 rounded-2xl border-2 border-coral bg-coral/10 p-3 text-center text-sm font-bold">
        Ulanishda xatolik. Sahifani yangilab ko‘ring.
      </p>
    );
  }
  return children;
}
