import { PageContainer } from "@/components/ui/PageContainer";

/** Route-level loading UI. Shown while a segment streams in. */
export default function Loading() {
  return (
    <PageContainer>
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center justify-center gap-4 py-24 text-center"
      >
        <span
          aria-hidden="true"
          className="nova-animate-float text-5xl"
        >
          🪐
        </span>
        <span className="inline-flex items-center gap-3 font-display text-lg text-ink-muted">
          <span
            aria-hidden="true"
            className="h-5 w-5 animate-spin rounded-full border-2 border-cyan-400/30 border-t-cyan-400"
          />
          Loading Nova…
        </span>
      </div>
    </PageContainer>
  );
}
