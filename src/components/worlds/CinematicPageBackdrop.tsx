"use client";

import Image from "next/image";
import { useWorld } from "./WorldProvider";

/**
 * Carries the selected film set beyond the hero and behind every route. The
 * intentionally softer grade keeps long-form learning content readable while
 * still making the page feel physically located inside the active world.
 */
export function CinematicPageBackdrop() {
  const { world, animationsEnabled } = useWorld();

  return (
    <div
      aria-hidden="true"
      data-playing={animationsEnabled ? "true" : "false"}
      className="nova-page-cinematic pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      <div key={world.id} className="nova-page-cinematic-camera absolute -inset-[5%]">
        <Image
          src={world.cinematicImage}
          alt=""
          fill
          priority
          sizes="100vw"
          draggable={false}
          className="nova-page-cinematic-image select-none object-cover object-center"
        />
      </div>
      <div className="nova-page-cinematic-wash absolute inset-0" />
      <div className="nova-page-cinematic-light absolute inset-0" />
      <div className="nova-page-cinematic-atmosphere absolute inset-0" />
      <div className="nova-page-cinematic-vignette absolute inset-0" />
    </div>
  );
}
