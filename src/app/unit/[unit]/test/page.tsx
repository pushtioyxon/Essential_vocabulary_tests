import { Suspense } from "react";
import { PageSkeleton } from "@/components/skeleton";
import { UnitGate } from "@/components/unit-gate";
import { notFound } from "next/navigation";
import { Quiz } from "@/components/quiz";
import { TOTAL_UNITS, isValidUnit } from "@/lib/config";
import { getUnitWords } from "@/lib/words";

export function generateStaticParams() {
  return Array.from({ length: TOTAL_UNITS }, (_, i) => ({ unit: String(i + 1) }));
}

export async function generateMetadata({ params }: PageProps<"/unit/[unit]/test">) {
  const { unit } = await params;
  return { title: `Unit ${unit} testi — Vocabulary` };
}

export default function Page({ params }: PageProps<"/unit/[unit]/test">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: { params: PageProps<"/unit/[unit]/test">["params"] }) {
  const unit = Number((await params).unit);
  if (!isValidUnit(unit)) notFound();
  return (
    <UnitGate unit={unit}>
      <Quiz unit={unit} words={getUnitWords(unit)} />
    </UnitGate>
  );
}
