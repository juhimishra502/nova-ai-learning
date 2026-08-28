/**
 * Map a world's colour tokens onto the app's existing CSS custom properties so
 * that Tailwind utilities re-skin per world with no component changes. Applied
 * as an inline `style` on a `[data-world]` wrapper.
 *
 * We remap the semantic roles AND the brand cyan/purple ramps (which many
 * existing components reference directly) onto the world's primary/accent so
 * the whole UI recolours coherently.
 */
import type { CSSProperties } from "react";
import type { World } from "./types";

export function worldCssVars(world: World): CSSProperties {
  const c = world.colors;
  return {
    // Scene palette also drives the full-page atmosphere behind the app shell.
    "--world-sky-top": world.scene.sky[0],
    "--world-sky-bottom": world.scene.sky[1],
    "--world-particles": world.scene.particles,
    "--world-rim": world.scene.rimLight,
    // Background ramp (body reads --color-space-950)
    "--color-space-950": c.bg,
    "--color-space-900": c.bgRaised,
    "--color-space-850": c.surface,
    "--color-space-800": c.surfaceHover,
    "--color-space-700": c.borderStrong,
    // Surfaces & borders
    "--color-surface": c.surface,
    "--color-surface-raised": c.surfaceHover,
    "--color-surface-hover": c.surfaceHover,
    "--color-border": c.border,
    "--color-border-strong": c.borderStrong,
    // Semantic roles
    "--color-primary": c.primary,
    "--color-primary-strong": c.primaryStrong,
    "--color-accent": c.accent,
    "--color-on-primary": c.onPrimary,
    "--color-ink": c.ink,
    "--color-ink-muted": c.inkMuted,
    "--color-success": c.success,
    "--color-warning": c.warning,
    "--color-focus": c.focus,
    // Brand ramps remapped to the world so existing cyan-*/purple-* utilities
    // (badges, gradients, glows) follow the world identity.
    "--color-cyan-300": c.primary,
    "--color-cyan-400": c.primary,
    "--color-cyan-500": c.primaryStrong,
    "--color-purple-300": c.accent,
    "--color-purple-400": c.accent,
    "--color-purple-500": c.accent,
  } as CSSProperties;
}
