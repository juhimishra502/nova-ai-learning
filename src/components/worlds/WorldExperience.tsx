"use client";

import dynamic from "next/dynamic";
import { useEffect, useState, useSyncExternalStore } from "react";
import { detectWebGL } from "@/components/crew/webgl";
import type { CrewBehavior } from "@/components/crew/characterConfig";
import { WORLDS } from "@/lib/worlds/registry";
import type { WorldId } from "@/lib/worlds/types";
import { useWorld } from "./WorldProvider";

const WorldCanvas = dynamic(
  () => import("./WorldCanvas").then((module) => module.WorldCanvas),
  { ssr: false, loading: () => <WorldLoading /> },
);

const subscribeOnce = () => () => undefined;

export function WorldExperience({
  variant = "hero",
}: {
  variant?: "hero" | "home";
}) {
  const {
    world,
    worldId,
    setWorld,
    animationsPaused,
    setAnimationsPaused,
    animationsEnabled,
    prefersReducedMotion,
    motionProfile,
  } = useWorld();
  const webgl = useSyncExternalStore(subscribeOnce, detectWebGL, () => false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [behavior, setBehavior] = useState<CrewBehavior>("wave");

  useEffect(() => {
    if (behavior === "idle") return;
    const timer = window.setTimeout(
      () => setBehavior("idle"),
      behavior === "celebrate" ? 1500 : 1900,
    );
    return () => window.clearTimeout(timer);
  }, [behavior]);

  function chooseWorld(id: WorldId) {
    setWorld(id);
    setPickerOpen(false);
    setBehavior("celebrate");
  }

  function greetCrew() {
    setBehavior((current) =>
      current === "wave" ? "celebrate" : current === "celebrate" ? "point" : "wave",
    );
  }

  return (
    <section
      aria-label={`Animated ${world.name} world with ${world.cast
        .map((character) => character.name)
        .join(", ")}`}
      className={
        "nova-world-frame relative isolate overflow-hidden rounded-card-lg border border-border/80 shadow-raised " +
        (variant === "home" ? "min-h-[19rem]" : "min-h-[25rem] sm:min-h-[29rem]")
      }
      style={{
        background: `radial-gradient(circle at 72% 18%, ${world.colors.accent}36, transparent 32%), linear-gradient(155deg, ${world.scene.sky[0]}, ${world.scene.sky[1]} 72%)`,
      }}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_15%,rgba(255,255,255,0.13),transparent_1.5px)] bg-[length:34px_34px] opacity-40" />

      {variant === "home" ? (
        <div className="pointer-events-none absolute left-4 top-4 z-20 max-w-[15rem] rounded-card bg-space-950/72 p-4 backdrop-blur-md sm:left-6 sm:top-6">
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-cyan-300">
            {world.emoji} {world.name}
          </p>
          <p className="mt-2 font-display text-lg leading-snug text-ink">
            {world.crew.greeting}
          </p>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-5 top-5 z-20 rounded-pill border border-white/15 bg-space-950/55 px-4 py-2 backdrop-blur-md">
          <p className="text-sm font-bold text-ink">
            <span aria-hidden="true">{world.emoji}</span> {world.name}
          </p>
        </div>
      )}

      <div className="absolute inset-0 z-10">
        {webgl ? (
          <WorldCanvas
            world={world}
            behavior={behavior}
            animationsEnabled={animationsEnabled}
            motionProfile={motionProfile}
            variant={variant}
          />
        ) : (
          <WorldFallback cast={world.cast} worldName={world.name} />
        )}
      </div>

      <div className="absolute inset-x-3 bottom-3 z-30 flex flex-wrap items-end justify-between gap-2 sm:inset-x-5 sm:bottom-5">
        <div className="relative">
          <button
            type="button"
            aria-expanded={pickerOpen}
            aria-controls={`world-picker-${variant}`}
            onClick={() => setPickerOpen((open) => !open)}
            className="min-h-touch rounded-pill border border-white/15 bg-space-950/78 px-4 py-2 font-display text-sm font-bold text-ink shadow-card backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-focus"
          >
            Change world <span aria-hidden="true">⌄</span>
          </button>

          {pickerOpen ? (
            <div
              id={`world-picker-${variant}`}
              role="group"
              aria-label="Choose a Nova world"
              className="absolute bottom-14 left-0 grid w-[min(31rem,calc(100vw-3rem))] grid-cols-2 gap-2 rounded-card border border-border bg-space-950/95 p-3 shadow-raised backdrop-blur-xl sm:grid-cols-4"
            >
              {(Object.keys(WORLDS) as WorldId[]).map((id) => {
                const option = WORLDS[id];
                const active = id === worldId;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => chooseWorld(id)}
                    className={
                      "min-h-touch rounded-field px-3 py-2 text-left text-xs font-bold transition focus-visible:ring-2 focus-visible:ring-focus " +
                      (active
                        ? "bg-primary text-on-primary"
                        : "bg-surface text-ink hover:bg-surface-hover")
                    }
                  >
                    <span className="block text-base" aria-hidden="true">
                      {option.emoji}
                    </span>
                    {option.name}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={greetCrew}
            className="min-h-touch rounded-pill border border-white/15 bg-space-950/78 px-4 py-2 font-display text-sm font-bold text-ink backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-focus"
          >
            <span aria-hidden="true">👋</span> Greet the crew
          </button>
          <button
            type="button"
            disabled={prefersReducedMotion}
            onClick={() => setAnimationsPaused(!animationsPaused)}
            className="min-h-touch rounded-pill border border-white/15 bg-space-950/78 px-4 py-2 font-display text-sm font-bold text-ink backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-focus disabled:cursor-not-allowed disabled:opacity-55"
          >
            {animationsEnabled ? "Ⅱ Pause motion" : "▶ Play motion"}
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {animationsEnabled
          ? `${world.name} animations are playing.`
          : `${world.name} animations are paused.`}
      </p>
    </section>
  );
}

function WorldLoading() {
  return (
    <div className="grid h-full w-full place-items-center" role="status">
      <span className="rounded-pill bg-space-950/65 px-4 py-2 text-sm font-bold text-ink-muted backdrop-blur">
        Bringing the Nova crew on stage…
      </span>
    </div>
  );
}

function WorldFallback({
  cast,
  worldName,
}: {
  cast: readonly { emoji: string; name: string }[];
  worldName: string;
}) {
  return (
    <div className="flex h-full items-center justify-center px-6 pb-20 pt-16">
      <div
        className="grid w-full max-w-xl items-end gap-3 text-center"
        style={{ gridTemplateColumns: `repeat(${cast.length}, minmax(0, 1fr))` }}
      >
        {cast.map((character, index) => (
          <FallbackCrew
            key={character.name}
            emoji={character.emoji}
            name={character.name}
            featured={index === Math.floor(cast.length / 2)}
            delay={`${index * 120}ms`}
          />
        ))}
      </div>
      <span className="sr-only">Static fallback for {worldName}</span>
    </div>
  );
}

function FallbackCrew({
  emoji,
  name,
  featured = false,
  delay,
}: {
  emoji: string;
  name: string;
  featured?: boolean;
  delay: string;
}) {
  return (
    <div
      className="nova-animate-float rounded-card border border-white/10 bg-white/8 p-3 shadow-card backdrop-blur"
      style={{ animationDelay: delay, transform: featured ? "scale(1.08)" : undefined }}
    >
      <span className={featured ? "text-6xl" : "text-5xl"} aria-hidden="true">
        {emoji}
      </span>
      <span className="mt-2 block font-display text-sm font-bold text-ink">{name}</span>
    </div>
  );
}
