"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { RobotCatModel, type RobotCatAnimation } from "./RobotCat3D";
import { usePrefersReducedMotion } from "@/lib/worlds/useReducedMotion";
import { useWorld } from "@/components/worlds/WorldProvider";

const MASCOT_SIZE = 112;
const PLAY_MODES: RobotCatAnimation[] = ["fly", "wave", "talk", "idle"];

/**
 * Independent 3D screen mascot. It never follows, replaces or blocks the
 * pointer; it chooses its own destinations and cycles through playful poses.
 */
export function RoamingRobotCatMascot() {
  const wrapper = useRef<HTMLDivElement>(null);
  const current = useRef({ x: -MASCOT_SIZE, y: -MASCOT_SIZE });
  const target = useRef({ x: -MASCOT_SIZE, y: -MASCOT_SIZE });
  const nextDestinationAt = useRef(0);
  const modeIndex = useRef(0);
  const [animation, setAnimation] = useState<RobotCatAnimation>("fly");
  const reducedMotion = usePrefersReducedMotion();
  const { animationsEnabled } = useWorld();
  const movementDisabled = reducedMotion || !animationsEnabled;

  useEffect(() => {
    if (movementDisabled) return;

    const startX = Math.max(16, window.innerWidth - MASCOT_SIZE - 34);
    const startY = Math.max(72, window.innerHeight * 0.3);
    current.current = { x: startX, y: startY };
    target.current = { x: startX, y: startY };
    nextDestinationAt.current = performance.now() + 1800;

    const chooseDestination = (now: number) => {
      const margin = 22;
      const maxX = Math.max(margin, window.innerWidth - MASCOT_SIZE - margin);
      const maxY = Math.max(88, window.innerHeight - MASCOT_SIZE - 88);
      target.current = {
        x: margin + Math.random() * Math.max(1, maxX - margin),
        y: 72 + Math.random() * Math.max(1, maxY - 72),
      };
      nextDestinationAt.current = now + 3000 + Math.random() * 2200;
    };

    let frame = 0;
    const roam = (now: number) => {
      if (now >= nextDestinationAt.current) chooseDestination(now);
      current.current.x += (target.current.x - current.current.x) * 0.022;
      current.current.y += (target.current.y - current.current.y) * 0.022;
      if (wrapper.current) {
        wrapper.current.style.transform = `translate3d(${current.current.x + MASCOT_SIZE}px, ${current.current.y + MASCOT_SIZE}px, 0)`;
      }
      frame = window.requestAnimationFrame(roam);
    };
    frame = window.requestAnimationFrame(roam);

    const modeTimer = window.setInterval(() => {
      modeIndex.current = (modeIndex.current + 1) % PLAY_MODES.length;
      setAnimation(PLAY_MODES[modeIndex.current]);
    }, 3600);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(modeTimer);
    };
  }, [movementDisabled]);

  return (
    <div
      ref={wrapper}
      aria-hidden="true"
      data-testid="roaming-robot-cat"
      className={`pointer-events-none fixed z-[40] hidden md:block drop-shadow-[0_8px_16px_rgba(0,25,65,0.35)] ${
        movementDisabled ? "bottom-24 right-4" : "left-0 top-0"
      }`}
      style={{
        width: MASCOT_SIZE,
        height: MASCOT_SIZE,
        left: movementDisabled ? undefined : -MASCOT_SIZE,
        top: movementDisabled ? undefined : -MASCOT_SIZE,
        willChange: movementDisabled ? undefined : "transform",
      }}
    >
      <Canvas
        camera={{ position: [0, 1.25, 7.1], fov: 38, near: 0.1, far: 20 }}
        dpr={1}
        frameloop={movementDisabled ? "demand" : "always"}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <ambientLight intensity={1.8} />
        <hemisphereLight args={["#ffffff", "#4a91b7", 1.6]} />
        <directionalLight position={[-3, 5, 5]} intensity={3.2} color="#fff8e8" />
        <RobotCatModel animation={movementDisabled ? "idle" : animation} active={!movementDisabled} />
      </Canvas>
    </div>
  );
}
