"use client";

import Image from "next/image";
import { useState } from "react";
import { WORLDS } from "@/lib/worlds/registry";
import type { WorldId } from "@/lib/worlds/types";
import {
  CINEMATIC_CAMERA_BEATS,
  CinematicWorldBackdrop,
} from "./CinematicWorldBackdrop";
import { useWorld } from "./WorldProvider";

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
  } = useWorld();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [cameraBeat, setCameraBeat] = useState(0);

  function chooseWorld(id: WorldId) {
    setWorld(id);
    setPickerOpen(false);
    setCameraBeat(0);
  }

  function changeCamera() {
    setCameraBeat((current) => (current + 1) % CINEMATIC_CAMERA_BEATS);
  }

  return (
    <section
      aria-label={`Animated ${world.name} world with ${world.cast
        .map((character) => character.name)
        .join(", ")}`}
      className={
        "nova-world-frame relative isolate overflow-hidden rounded-card-lg border border-border/80 shadow-raised " +
        (variant === "home"
          ? "min-h-[32rem] sm:min-h-[37rem]"
          : "min-h-[32rem] sm:min-h-[39rem]")
      }
      style={{
        background: `radial-gradient(circle at 72% 18%, ${world.colors.accent}36, transparent 32%), linear-gradient(155deg, ${world.scene.sky[0]}, ${world.scene.sky[1]} 72%)`,
      }}
    >
      {variant === "home" ? (
        <div
          className="pointer-events-none absolute left-4 top-4 z-20 max-w-[22rem] rounded-[1.4rem] border border-white/15 bg-[#07101e]/64 p-4 shadow-2xl backdrop-blur-xl sm:left-7 sm:top-7 sm:p-5"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-cyan-300">
            Nova original · Live world
          </p>
          <p className="mt-3 font-display text-2xl leading-[1.05] text-white sm:text-3xl">
            Enter {world.name}
          </p>
          <p className="mt-3 text-sm leading-relaxed text-white/78 sm:text-base">
            {world.tagline}. {world.crew.greeting}
          </p>
          <div className="mt-4 flex flex-wrap gap-1.5" aria-label="World cast">
            {world.cast.map((character) => (
              <span
                key={character.name}
                className="rounded-full border border-white/12 bg-white/8 px-2.5 py-1 text-[0.68rem] font-bold text-white/82"
              >
                {character.name}
              </span>
            ))}
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute left-5 top-5 z-20 rounded-card border border-border bg-space-850/78 px-4 py-3 shadow-sm backdrop-blur-xl">
          <p className="text-sm font-bold text-ink">
            <span aria-hidden="true">{world.emoji}</span> {world.name}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-2 text-[0.68rem] font-semibold text-ink-muted">
            {world.cast.map((character) => (
              <span key={character.name}>{character.name}</span>
            ))}
          </div>
        </div>
      )}

      <div className="absolute inset-0 z-10">
        <CinematicWorldBackdrop
          src={world.cinematicImage}
          cameraBeat={cameraBeat}
          playing={animationsEnabled}
          priority={variant === "home"}
        />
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
              className="absolute bottom-14 left-0 grid w-[min(38rem,calc(100vw-3rem))] grid-cols-2 gap-2 rounded-[1rem] border border-white/14 bg-[#070b16]/95 p-3 shadow-2xl backdrop-blur-3xl sm:grid-cols-4"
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
                      "group relative min-h-[6.4rem] overflow-hidden rounded-[0.7rem] border text-left text-xs font-bold transition focus-visible:ring-2 focus-visible:ring-focus " +
                      (active
                        ? "border-primary text-white shadow-glow-cyan"
                        : "border-white/10 text-white hover:border-white/25")
                    }
                  >
                    <Image
                      src={option.cinematicImage}
                      alt=""
                      fill
                      sizes="150px"
                      className="object-cover object-[70%_45%] transition duration-700 group-hover:scale-110"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/12 to-transparent" />
                    <span className="absolute inset-x-2.5 bottom-2.5">{option.name}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={changeCamera}
            className="min-h-touch rounded-pill border border-white/15 bg-space-950/78 px-4 py-2 font-display text-sm font-bold text-ink backdrop-blur-md transition hover:-translate-y-0.5 hover:border-cyan-400/60 focus-visible:ring-2 focus-visible:ring-focus"
          >
            <span aria-hidden="true">◉</span> Change camera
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
