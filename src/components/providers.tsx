"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { setTelegramColors, tg } from "@/lib/client";

type Theme = "light" | "dark";
type Ctx = { theme: Theme; toggle: () => void };

const ThemeContext = createContext<Ctx>({ theme: "light", toggle: () => {} });
export const useTheme = () => useContext(ThemeContext);

const BG: Record<Theme, string> = { light: "#f4f7fc", dark: "#0f1a2e" };

function systemTheme(): Theme {
  const app = tg();
  if (app?.initData) return app.colorScheme;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function apply(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  setTelegramColors(BG[theme]);
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    const app = tg();
    if (app?.initData) {
      app.ready();
      app.expand();
      if (app.isVersionAtLeast("7.7")) app.disableVerticalSwipes?.();
    }

    const saved = localStorage.getItem("theme") as Theme | null;
    const initial = saved ?? systemTheme();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mavzu faqat brauzerda ma'lum
    setTheme(initial);
    apply(initial);

    // Foydalanuvchi o'zi tanlamagan bo'lsa, Telegram mavzusiga ergashamiz
    const onTheme = () => {
      if (localStorage.getItem("theme")) return;
      const t = systemTheme();
      setTheme(t);
      apply(t);
    };
    app?.onEvent("themeChanged", onTheme);
    return () => app?.offEvent("themeChanged", onTheme);
  }, []);

  const toggle = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("theme", next);
      apply(next);
      return next;
    });
  }, []);

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

/** Telegram'ning tepadagi "orqaga" tugmasini sahifaga bog'laydi. */
export function useTelegramBack(href: string) {
  const router = useRouter();
  useEffect(() => {
    const app = tg();
    if (!app?.initData || !app.isVersionAtLeast("6.1")) return;
    const onClick = () => router.push(href);
    app.BackButton.onClick(onClick);
    app.BackButton.show();
    return () => {
      app.BackButton.offClick(onClick);
      app.BackButton.hide();
    };
  }, [href, router]);
}
