import type { PresentationBand } from "@/lib/data/constants";
import type { MissionMotif } from "@/lib/content/types";
import { cn } from "@/lib/cn";

/**
 * Local, brand-consistent mission artwork — pure SVG + CSS gradients, no remote
 * images. The composition changes per band:
 *  - Discovery: large focal character, brighter, few labels.
 *  - Studio: layered cinematic shapes, moderate density.
 *  - Maker Lab: technical grid / schematic, mature and low-mascot.
 * Decorative (aria-hidden); no animation, so reduced-motion is inherently safe.
 */
export function MissionArt({
  motif,
  band,
  icon,
  gradientFrom,
  gradientTo,
  className,
}: {
  motif: MissionMotif;
  band: PresentationBand;
  icon: string;
  gradientFrom: string;
  gradientTo: string;
  className?: string;
}) {
  const height =
    band === "discovery" ? "h-40" : band === "studio" ? "h-32" : "h-28";
  const iconSize =
    band === "discovery" ? "text-7xl" : band === "studio" ? "text-5xl" : "text-3xl";

  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative w-full overflow-hidden rounded-t-card bg-gradient-to-br",
        gradientFrom,
        gradientTo,
        height,
        className,
      )}
    >
      {band === "maker-lab" ? <SchematicLayer motif={motif} /> : null}
      {band === "studio" ? <CinematicLayer /> : null}
      {band === "discovery" ? <SpotlightLayer /> : null}

      <div className="absolute inset-0 grid place-items-center">
        <span
          className={cn(
            iconSize,
            "leading-none drop-shadow-[0_4px_16px_rgba(5,6,26,0.6)]",
            band === "maker-lab" && "opacity-80",
          )}
        >
          {icon}
        </span>
      </div>

      {band === "maker-lab" ? (
        <span className="absolute bottom-1.5 left-2 font-mono text-[0.6rem] uppercase tracking-widest text-ink-muted/80">
          {motif}.schema
        </span>
      ) : null}
    </div>
  );
}

/** Bright, playful glow + orbiting dots for Discovery. */
function SpotlightLayer() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 200 100"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <radialGradient id="spot" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="rgba(140,246,255,0.55)" />
          <stop offset="100%" stopColor="rgba(140,246,255,0)" />
        </radialGradient>
      </defs>
      <rect width="200" height="100" fill="url(#spot)" />
      <circle cx="30" cy="24" r="3" fill="rgba(255,255,255,0.7)" />
      <circle cx="170" cy="30" r="2.5" fill="rgba(196,165,255,0.8)" />
      <circle cx="150" cy="72" r="3.5" fill="rgba(255,255,255,0.6)" />
      <circle cx="42" cy="74" r="2.5" fill="rgba(140,246,255,0.8)" />
    </svg>
  );
}

/** Layered translucent panels for a cinematic Studio look. */
function CinematicLayer() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 200 100"
      preserveAspectRatio="none"
    >
      <polygon points="0,100 60,20 90,100" fill="rgba(34,211,238,0.18)" />
      <polygon points="80,100 140,10 200,100" fill="rgba(168,85,247,0.18)" />
      <line x1="0" y1="70" x2="200" y2="55" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
    </svg>
  );
}

/** Technical grid + schematic ticks for Maker Lab. */
function SchematicLayer({ motif }: { motif: MissionMotif }) {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 200 100"
      preserveAspectRatio="none"
    >
      <defs>
        <pattern id={`grid-${motif}`} width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M16 0 L0 0 0 16" fill="none" stroke="rgba(140,246,255,0.14)" strokeWidth="0.6" />
        </pattern>
      </defs>
      <rect width="200" height="100" fill={`url(#grid-${motif})`} />
      <rect x="12" y="18" width="40" height="24" fill="none" stroke="rgba(140,246,255,0.35)" strokeWidth="0.8" />
      <line x1="52" y1="30" x2="90" y2="30" stroke="rgba(196,165,255,0.5)" strokeWidth="0.8" />
      <circle cx="90" cy="30" r="2" fill="rgba(196,165,255,0.7)" />
    </svg>
  );
}
