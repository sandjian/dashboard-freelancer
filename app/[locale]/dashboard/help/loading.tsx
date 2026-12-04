export default function Loading() {
  return (
    <div className="w-full space-y-6 sm:space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-9 w-52 rounded-lg bg-[var(--cb-line-2)]" />
        <div className="h-4 w-72 max-w-full rounded-full bg-[var(--cb-well)]" />
      </div>

      <div className="h-56 w-full rounded-[26px] bg-[var(--cb-line-2)]" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 rounded-[20px] glass-pane p-5" />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 h-72 rounded-[22px] glass-pane p-6" />
        <div className="lg:col-span-4 space-y-5">
          <div className="h-40 rounded-[22px] glass-pane" />
          <div className="h-36 rounded-[22px] glass-pane" />
        </div>
      </div>
    </div>
  );
}
