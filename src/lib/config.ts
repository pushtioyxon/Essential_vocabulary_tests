export const BOOK = 1;
export const TOTAL_UNITS = 30;
/**
 * Boshlang'ich holatda ochiq unitlar. O'qituvchi keyin panel orqali
 * istalgan unitni ochadi yoki yopadi (bazada saqlanadi).
 */
export const DEFAULT_UNLOCKED = [1, 2, 3, 4, 5, 6];

export const isValidUnit = (unit: number) =>
  Number.isInteger(unit) && unit >= 1 && unit <= TOTAL_UNITS;

/** Unitlar ro'yxatini tozalaydi: faqat to'g'ri raqamlar, takrorsiz, tartiblangan. */
export const normalizeUnits = (list: unknown): number[] =>
  Array.isArray(list)
    ? [...new Set(list.map(Number).filter(isValidUnit))].sort((a, b) => a - b)
    : [];

export type UnitColor = { bg: string; shade: string; ink: string };

const PALETTE: UnitColor[] = [
  { bg: "#f2545b", shade: "#c93a41", ink: "#ffffff" }, // qizil
  { bg: "#f7913d", shade: "#d0701f", ink: "#ffffff" }, // apelsin
  { bg: "#f9c440", shade: "#d19c12", ink: "#3b2a00" }, // sariq
  { bg: "#3dbe6a", shade: "#28964f", ink: "#ffffff" }, // yashil
  { bg: "#2d8cff", shade: "#1b6fd6", ink: "#ffffff" }, // ko'k
  { bg: "#17b3a8", shade: "#0f8c83", ink: "#ffffff" }, // feruza
];

export const unitColor = (unit: number) => PALETTE[(unit - 1) % PALETTE.length];

export const TYPE_LABELS: Record<string, string> = {
  "n.": "ot",
  n: "ot",
  "v.": "fe’l",
  "adj.": "sifat",
  "adv.": "ravish",
  "prep.": "predlog",
  "conj.": "bog‘lovchi",
  "pron.": "olmosh",
};

export const typeLabel = (t: string) => TYPE_LABELS[t] ?? t;

export function starsFor(score: number, total: number) {
  const p = total ? score / total : 0;
  if (p >= 0.9) return 3;
  if (p >= 0.7) return 2;
  if (p >= 0.4) return 1;
  return 0;
}

export const pct = (score: number, total: number) =>
  total ? Math.round((score / total) * 100) : 0;
