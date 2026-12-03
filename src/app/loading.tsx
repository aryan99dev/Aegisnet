export default function Loading() {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-bg" aria-hidden>
      <div className="grid-bg absolute inset-0 opacity-60" />
      <div className="relative flex w-56 flex-col items-center gap-5">
        <span className="font-display text-2xl font-semibold tracking-tight text-ink">
          Aegisnet
        </span>
        <div className="h-px w-full overflow-hidden bg-border">
          <div className="h-full w-full animate-pulse bg-accent" />
        </div>
        <span className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Loading
        </span>
      </div>
    </div>
  );
}
