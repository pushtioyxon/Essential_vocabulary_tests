export function PageSkeleton() {
  return (
    <div className="mx-auto w-full max-w-3xl animate-pulse px-4 pt-4 sm:px-6 sm:pt-6" aria-busy>
      <div className="flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-surface-2" />
        <div className="h-6 flex-1 rounded-xl bg-surface-2" />
        <div className="size-11 rounded-2xl bg-surface-2" />
      </div>
      <div className="mt-5 h-36 rounded-[28px] bg-surface-2" />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-18 rounded-3xl bg-surface-2" />
        ))}
      </div>
    </div>
  );
}
