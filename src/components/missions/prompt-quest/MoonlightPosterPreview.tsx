import { COLOR_STOPS } from "@/lib/mission/prompt-quest/constants";
import type { PosterResult } from "@/lib/mission/prompt-quest/types";
import { cn } from "@/lib/cn";

/**
 * Deterministic Moonlight Market poster — pure local SVG + CSS gradients, safe
 * learner text only, no remote images, no randomness, no dangerouslySetInnerHTML.
 * The same PosterResult always renders the same poster. Responds to theme,
 * audience, attractions, mood, colours, event name, location, time, the
 * important detail, and (implicitly) prompt completeness via the resolved
 * values the simulator produced.
 */
const VIEWBOX: Record<PosterResult["format"], { w: number; h: number }> = {
  "portrait-poster": { w: 300, h: 400 },
  "square-social": { w: 340, h: 340 },
  "wide-banner": { w: 460, h: 260 },
};

export function MoonlightPosterPreview({
  result,
  className,
  showLabel = false,
}: {
  result: PosterResult;
  className?: string;
  showLabel?: boolean;
}) {
  const c = COLOR_STOPS[result.colorDirection];
  const gid = `pq-${result.colorDirection}-${result.format}`;
  const { w, h } = VIEWBOX[result.format];

  return (
    <figure className={cn("w-full", className)}>
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`Poster for ${result.eventName}, ${result.location}, ${result.time}`}
        className="mx-auto h-auto w-full max-w-sm rounded-card"
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={c.from} />
            <stop offset="100%" stopColor={c.to} />
          </linearGradient>
        </defs>
        <rect width={w} height={h} fill={`url(#${gid})`} rx="12" />

        {/* Moon + stars */}
        <circle cx={w - 48} cy="52" r="26" fill={c.ink} fillOpacity="0.85" />
        <circle cx={w - 40} cy="46" r="26" fill={c.from} fillOpacity="0.9" />
        {[...Array(6)].map((_, i) => (
          <circle
            key={i}
            cx={20 + ((i * 53) % (w - 40))}
            cy={30 + ((i * 37) % 60)}
            r={i % 2 === 0 ? 2 : 1.4}
            fill={c.ink}
            fillOpacity="0.7"
          />
        ))}

        {/* Event name */}
        <text x={w / 2} y={h * 0.42} textAnchor="middle" fontSize={w * 0.09} fontWeight="700" fill={c.ink}>
          {truncate(result.eventName, 22)}
        </text>
        {/* Theme / mood */}
        <text x={w / 2} y={h * 0.52} textAnchor="middle" fontSize={w * 0.045} fill={c.ink} fillOpacity="0.9">
          {truncate(`${result.theme} · ${result.mood}`, 34)}
        </text>
        {/* Attractions */}
        <text x={w / 2} y={h * 0.62} textAnchor="middle" fontSize={w * 0.04} fill={c.ink} fillOpacity="0.85">
          {truncate(`${result.mainAttraction} · ${result.secondaryAttraction}`, 36)}
        </text>

        {/* Facts panel */}
        <rect x="16" y={h - 74} width={w - 32} height="58" rx="8" fill={c.ink} fillOpacity="0.14" />
        <text x="26" y={h - 50} fontSize={w * 0.042} fill={c.ink} fontWeight="600">
          📍 {truncate(result.location, 26)}
        </text>
        <text x="26" y={h - 30} fontSize={w * 0.042} fill={c.ink} fontWeight="600">
          🕘 {truncate(result.time, 26)}
        </text>
        <text x={w - 26} y={h - 40} textAnchor="end" fontSize={w * 0.036} fill={c.ink} fillOpacity="0.85">
          {truncate(result.audience, 18)}
        </text>
      </svg>

      {showLabel ? (
        <figcaption className="mt-2 text-center text-sm text-ink-muted">
          {result.eventName}
        </figcaption>
      ) : null}
    </figure>
  );
}

function truncate(text: string, max: number): string {
  const t = (text ?? "").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}
