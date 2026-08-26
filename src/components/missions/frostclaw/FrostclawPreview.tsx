import {
  LABELS,
  PALETTE_COLORS,
  type BodyForm,
} from "@/lib/mission/frostclaw/constants";
import type { Creature } from "@/lib/mission/frostclaw/types";
import { cn } from "@/lib/cn";

/**
 * Deterministic creature preview — pure local SVG + CSS gradients, no remote
 * images and no randomness, so the same creature data always renders the same
 * picture (and survives reload). Custom features render as trimmed text only
 * (never dangerouslySetInnerHTML).
 */
export function FrostclawPreview({
  creature,
  className,
  showLabel = true,
}: {
  creature: Creature;
  className?: string;
  showLabel?: boolean;
}) {
  const palette = PALETTE_COLORS[creature.colorPalette];
  const gid = `fc-${creature.colorPalette}`;
  const description = `${LABELS.bodyForm[creature.bodyForm]} creature with ${LABELS.feature[creature.mainFeature]} and ${LABELS.feature[creature.secondaryFeature]}`;

  return (
    <figure className={cn("w-full", className)}>
      <svg
        viewBox="0 0 200 160"
        role="img"
        aria-label={`${creature.name || "Frostclaw creature"}: ${description}`}
        className="h-auto w-full"
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={palette.from} />
            <stop offset="100%" stopColor={palette.to} />
          </linearGradient>
          <radialGradient id={`${gid}-glow`} cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor={palette.glow} stopOpacity="0.5" />
            <stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="200" height="160" fill={`url(#${gid}-glow)`} />
        <Body form={creature.bodyForm} fill={`url(#${gid})`} stroke={palette.glow} />
        <Accents creature={creature} glow={palette.glow} />
        <Eye sense={creature.specialSense} glow={palette.glow} />
      </svg>

      {showLabel ? (
        <figcaption className="mt-2 text-center text-sm text-ink-muted">
          {creature.name || "Unnamed creature"}
          {creature.customFeature?.trim()
            ? ` · ${creature.customFeature.trim()}`
            : ""}
        </figcaption>
      ) : null}
    </figure>
  );
}

function Body({
  form,
  fill,
  stroke,
}: {
  form: BodyForm;
  fill: string;
  stroke: string;
}) {
  const common = { fill, stroke, strokeWidth: 2, strokeOpacity: 0.5 };
  switch (form) {
    case "quadruped":
      return (
        <g {...common}>
          <ellipse cx="100" cy="90" rx="52" ry="30" />
          <circle cx="150" cy="70" r="20" />
          <rect x="70" y="112" width="8" height="26" rx="4" />
          <rect x="92" y="112" width="8" height="26" rx="4" />
          <rect x="116" y="112" width="8" height="26" rx="4" />
          <rect x="60" y="112" width="8" height="24" rx="4" />
        </g>
      );
    case "biped":
      return (
        <g {...common}>
          <rect x="78" y="60" width="44" height="60" rx="20" />
          <circle cx="100" cy="46" r="20" />
          <rect x="84" y="118" width="10" height="30" rx="5" />
          <rect x="106" y="118" width="10" height="30" rx="5" />
        </g>
      );
    case "serpentine":
      return (
        <g fill="none" stroke={fill} strokeWidth="26" strokeLinecap="round">
          <path d="M30 120 Q70 60 100 100 T170 70" />
          <circle cx="170" cy="70" r="15" fill={fill} stroke={stroke} strokeWidth="2" />
        </g>
      );
    case "avian":
      return (
        <g {...common}>
          <ellipse cx="100" cy="92" rx="34" ry="26" />
          <circle cx="128" cy="70" r="16" />
          <path d="M66 92 L20 60 L70 82 Z" />
          <path d="M134 92 L180 60 L130 82 Z" />
          <rect x="90" y="116" width="7" height="20" rx="3" />
          <rect x="106" y="116" width="7" height="20" rx="3" />
        </g>
      );
    case "blob":
      return (
        <g {...common}>
          <path d="M60 110 Q50 60 100 55 Q155 58 148 108 Q150 135 100 135 Q55 135 60 110 Z" />
        </g>
      );
    case "insectoid":
      return (
        <g {...common}>
          <ellipse cx="80" cy="92" rx="24" ry="18" />
          <ellipse cx="118" cy="92" rx="26" ry="20" />
          <circle cx="150" cy="82" r="14" />
          <line x1="70" y1="104" x2="55" y2="132" stroke={stroke} strokeWidth="3" />
          <line x1="95" y1="106" x2="90" y2="134" stroke={stroke} strokeWidth="3" />
          <line x1="120" y1="108" x2="128" y2="134" stroke={stroke} strokeWidth="3" />
        </g>
      );
  }
}

/** A few accents keyed by the creature's features (deterministic). */
function Accents({
  creature,
  glow,
}: {
  creature: Creature;
  glow: string;
}) {
  const has = (f: Creature["mainFeature"]) =>
    creature.mainFeature === f || creature.secondaryFeature === f;
  return (
    <g>
      {has("heat-core") ? (
        <circle cx="100" cy="90" r="10" fill={glow} fillOpacity="0.8" />
      ) : null}
      {has("thick-fur") ? (
        <ellipse cx="100" cy="90" rx="58" ry="34" fill="none" stroke={glow} strokeOpacity="0.4" strokeDasharray="2 5" strokeWidth="3" />
      ) : null}
      {has("wind-sail-fins") ? (
        <path d="M100 58 L112 30 L124 60 Z" fill={glow} fillOpacity="0.7" />
      ) : null}
      {has("reflective-scales") ? (
        <g fill={glow} fillOpacity="0.35">
          <circle cx="88" cy="86" r="4" />
          <circle cx="104" cy="94" r="4" />
          <circle cx="118" cy="84" r="4" />
        </g>
      ) : null}
      {has("grip-pads") ? (
        <g fill={glow} fillOpacity="0.6">
          <circle cx="74" cy="138" r="4" />
          <circle cx="120" cy="138" r="4" />
        </g>
      ) : null}
    </g>
  );
}

function Eye({
  sense,
  glow,
}: {
  sense: Creature["specialSense"];
  glow: string;
}) {
  const color = sense === "heat-vision" ? "#ff7a8a" : glow;
  return (
    <g>
      <circle cx="150" cy="68" r="5" fill="#05061a" />
      <circle cx="150" cy="68" r="2.5" fill={color} />
      {sense === "echolocation" ? (
        <g fill="none" stroke={glow} strokeOpacity="0.5" strokeWidth="1.5">
          <path d="M160 60 Q168 68 160 76" />
          <path d="M164 56 Q176 68 164 80" />
        </g>
      ) : null}
    </g>
  );
}
