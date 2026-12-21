"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { WORLD_LIST } from "@/lib/worlds/registry";
import { useWorld } from "./WorldProvider";

export function WorldSwitcher({ compact = false }: { compact?: boolean }) {
  const { world, worldId, setWorld } = useWorld();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="cinematic-world-menu"
        onClick={() => setOpen((current) => !current)}
        className="nova-world-trigger group flex min-h-touch items-center gap-2 rounded-[0.8rem] border border-border bg-space-850/78 px-2.5 text-left text-ink shadow-sm backdrop-blur-2xl"
      >
        <span className="relative h-8 w-11 overflow-hidden rounded-[0.45rem] ring-1 ring-white/15">
          <Image
            src={world.cinematicImage}
            alt=""
            fill
            sizes="44px"
            className="object-cover object-[72%_45%] transition duration-500 group-hover:scale-110"
          />
        </span>
        {!compact ? (
          <span className="min-w-0">
            <span className="block text-[0.58rem] font-bold uppercase tracking-[0.18em] text-ink-muted">
              Current world
            </span>
            <span className="block max-w-28 truncate text-xs font-bold text-ink">
              {world.name}
            </span>
          </span>
        ) : null}
        <span aria-hidden="true" className="ml-auto text-xs text-ink-muted">
          {open ? "↑" : "↓"}
        </span>
      </button>

      {open ? (
        <div
          id="cinematic-world-menu"
          role="dialog"
          aria-label="Choose your cinematic world"
          className="nova-world-menu absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[min(42rem,calc(100vw-2rem))] rounded-[1.1rem] border border-border bg-space-900/96 p-3 shadow-2xl backdrop-blur-3xl"
        >
          <div className="mb-3 flex items-end justify-between px-1">
            <div>
              <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-cyan-300">
                Nova worlds
              </p>
              <p className="mt-1 text-sm text-ink-muted">Enter a different film set</p>
            </div>
            <span className="text-[0.65rem] font-semibold text-ink-faint">8 worlds</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {WORLD_LIST.map((option) => {
              const active = option.id === worldId;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setWorld(option.id);
                    setOpen(false);
                  }}
                  className="nova-world-option group relative min-h-[7.5rem] overflow-hidden rounded-[0.8rem] border border-white/10 text-left focus-visible:ring-2 focus-visible:ring-focus"
                >
                  <Image
                    src={option.cinematicImage}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 160px, 45vw"
                    className="object-cover object-[70%_45%] transition duration-700 group-hover:scale-110"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/18 to-transparent" />
                  <span className="absolute inset-x-2 bottom-2">
                    <span className="block text-xs font-bold text-white">{option.name}</span>
                    <span className="mt-0.5 block truncate text-[0.6rem] text-white/66">
                      {option.cast.map((member) => member.name).join(" · ")}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary shadow-[0_0_14px_var(--color-primary)] opacity-0 transition group-aria-pressed:opacity-100"
                  />
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function ImmersionToggle({ compact = false }: { compact?: boolean }) {
  const { immersiveEnabled, setImmersiveEnabled } = useWorld();

  return (
    <button
      type="button"
      aria-label={compact ? "Cinematic immersion" : `Atmosphere: ${immersiveEnabled ? "Immersive" : "Calm"}`}
      aria-pressed={immersiveEnabled}
      data-active={immersiveEnabled ? "true" : "false"}
      onClick={() => setImmersiveEnabled(!immersiveEnabled)}
      className="nova-immersion-toggle group flex min-h-touch items-center gap-2.5 rounded-[0.8rem] border border-border bg-space-850/78 px-2.5 text-left shadow-sm backdrop-blur-2xl"
    >
      <span className="nova-toggle-track relative h-6 w-11 rounded-full bg-space-800 ring-1 ring-border transition">
        <span className="nova-toggle-aura absolute inset-0 rounded-full opacity-0 transition" />
        <span className="nova-toggle-knob absolute left-1 top-1 h-4 w-4 rounded-full bg-ink shadow-md transition-transform duration-300" />
      </span>
      {!compact ? (
        <span>
          <span className="block text-[0.58rem] font-bold uppercase tracking-[0.18em] text-ink-muted">
            Atmosphere
          </span>
          <span className="block text-xs font-bold text-ink">
            {immersiveEnabled ? "Immersive" : "Calm"}
          </span>
        </span>
      ) : null}
    </button>
  );
}
