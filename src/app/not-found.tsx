import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <div className="grid size-24 place-items-center rounded-[30px] bg-sky text-white shadow-[0_6px_0_#1c80d6]">
        <SearchX className="size-12" strokeWidth={2.2} />
      </div>
      <h1 className="mt-6 text-2xl font-black">Sahifa topilmadi</h1>
      <Link href="/" className="mt-6 rounded-3xl bg-brand px-8 py-4 text-lg font-black text-white shadow-[0_5px_0_#1b6fd6]">
        Bosh sahifaga
      </Link>
    </main>
  );
}
