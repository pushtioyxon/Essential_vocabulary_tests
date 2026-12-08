/** Client va server o'rtasida umumiy turlar. */

export type Dir = "eu" | "ue"; // eu: inglizcha → o'zbekcha, ue: o'zbekcha → inglizcha

export type AnswerRec = { i: number; word: string; dir: Dir; choice: string; ok: boolean };

export type UnitBest = { unit: number; best: number; total: number; attempts: number };

export type Student = {
  id: number;
  firstName: string;
  lastName: string | null;
  username: string | null;
  photoUrl: string | null;
  lastSeen: string;
  attempts: number;
  bests: UnitBest[];
};

export type Attempt = {
  id: number;
  unit: number;
  score: number;
  total: number;
  durationMs: number;
  createdAt: string;
  answers: AnswerRec[];
};

export type MeResponse = {
  user: { id: number; firstName: string; photoUrl: string | null };
  isTeacher: boolean;
  bests: UnitBest[];
  unlocked: number[];
};

export type UnitStat = {
  unit: number;
  attempts: number;
  students: number;
  avgPct: number;
  hardest: { word: string; wrong: number; seen: number }[];
};

export type Overview = {
  unlocked: number[];
  students: Student[];
  units: UnitStat[];
  totals: { students: number; attempts: number; avgPct: number; activeToday: number };
};

export type StudentDetail = { student: Student; attempts: Attempt[] };
