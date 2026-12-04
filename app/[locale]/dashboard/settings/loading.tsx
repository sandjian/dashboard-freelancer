export default function Loading() {
  return (
    <div className="w-full space-y-6 sm:space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-9 w-48 rounded-lg bg-[var(--cb-line-2)]" />
        <div className="h-4 w-80 max-w-full rounded-full bg-[var(--cb-well)]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-3 rounded-[22px] glass-pane p-3 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 rounded-2xl bg-[var(--cb-well)]" />
          ))}
        </div>

        <div className="lg:col-span-9 rounded-[22px] glass-pane p-6 space-y-6">
          <div className="flex justify-between items-center pb-5 border-b border-[var(--cb-line)]">
            <div className="space-y-2">
              <div className="h-5 w-44 rounded-full bg-[var(--cb-line-2)]" />
              <div className="h-3.5 w-64 rounded-full bg-[var(--cb-well)]" />
            </div>
            <div className="h-9 w-32 rounded-full bg-[var(--cb-line-2)]" />
          </div>

          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-[var(--cb-well)]" />
            <div className="space-y-2">
              <div className="h-4 w-36 rounded-full bg-[var(--cb-line-2)]" />
              <div className="h-3 w-48 rounded-full bg-[var(--cb-well)]" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-10 rounded-xl bg-[var(--cb-well)]" />
            <div className="h-10 rounded-xl bg-[var(--cb-well)]" />
          </div>
        </div>
      </div>
    </div>
  );
}
