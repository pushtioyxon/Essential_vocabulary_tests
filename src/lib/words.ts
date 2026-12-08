import data from "../../clear.json";

export type Word = { word: string; uz: string; type: string };

const units = data.units as { unit: number; words: Word[] }[];

export function getUnitWords(unit: number): Word[] {
  return units.find((u) => u.unit === unit)?.words ?? [];
}
