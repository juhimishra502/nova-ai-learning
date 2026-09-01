"use client";

import Image from "next/image";
import type { CSSProperties } from "react";

const CAMERA_BEATS = [
  { x: "0%", y: "0%", scale: "1.035" },
  { x: "-1.8%", y: "0.8%", scale: "1.085" },
  { x: "1.4%", y: "-1%", scale: "1.065" },
] as const;

export const CINEMATIC_CAMERA_BEATS = CAMERA_BEATS.length;

/**
 * A deliberately layered scene rather than a flat hero image. The authored
 * frame supplies film-quality detail; the layers add camera drift, atmosphere,
 * depth and a readable UI-safe grade without making the learning controls part
 * of a WebGL render.
 */
export function CinematicWorldBackdrop({
  src,
  cameraBeat,
  playing,
  priority = false,
}: {
  src: string;
  cameraBeat: number;
  playing: boolean;
  priority?: boolean;
}) {
  const beat = CAMERA_BEATS[cameraBeat % CAMERA_BEATS.length];
  const cameraStyle = {
    "--cinematic-x": beat.x,
    "--cinematic-y": beat.y,
    "--cinematic-scale": beat.scale,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      data-playing={playing ? "true" : "false"}
      className="nova-cinematic-scene absolute inset-0 overflow-hidden bg-[#07101e]"
    >
      <div className="nova-cinematic-camera absolute -inset-[4%]" style={cameraStyle}>
        <div className="nova-cinematic-breathe absolute inset-0">
          <Image
            key={src}
            src={src}
            alt=""
            fill
            priority={priority}
            sizes="(min-width: 1280px) 1280px, 100vw"
            draggable={false}
            className="select-none object-cover object-center"
          />
        </div>
      </div>

      <div className="nova-cinematic-depth absolute inset-0" />
      <div className="nova-cinematic-light absolute inset-0" />
      <div className="nova-cinematic-fog nova-cinematic-fog-one absolute -inset-x-[22%] bottom-[-18%] h-[56%]" />
      <div className="nova-cinematic-fog nova-cinematic-fog-two absolute -inset-x-[18%] bottom-[-25%] h-[62%]" />
      <div className="nova-cinematic-dust absolute inset-0" />
      <div className="nova-cinematic-grade absolute inset-0" />
      <div className="nova-cinematic-grain absolute inset-0" />
      <div className="nova-cinematic-letterbox absolute inset-0" />
    </div>
  );
}
