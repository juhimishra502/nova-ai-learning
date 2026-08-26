"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useAnimations, useGLTF } from "@react-three/drei";
import { clone as cloneSkeleton } from "three/examples/jsm/utils/SkeletonUtils.js";
import * as THREE from "three";
import {
  ONE_SHOT_BEHAVIORS,
  type CrewBehavior,
  type CrewConfig,
} from "./characterConfig";
import type { MotionProfile } from "@/lib/worlds/motion";

interface CrewCharacterProps {
  config: CrewConfig;
  behavior: CrewBehavior;
  position?: [number, number, number];
  scaleMultiplier?: number;
  accentColor: string;
  /** Target yaw (radians) the character smoothly turns to face. */
  lookAtYaw: number;
  animationsEnabled: boolean;
  motionProfile: MotionProfile;
  /** Called when a one-shot behaviour (authored or synthesized) finishes. */
  onBehaviorDone?: () => void;
}

/** Find an action by clip name, case-insensitively. */
function resolveAction(
  actions: Record<string, THREE.AnimationAction | null>,
  name: string | undefined,
): THREE.AnimationAction | null {
  if (!name) return null;
  if (actions[name]) return actions[name]!;
  const lower = name.toLowerCase();
  for (const key of Object.keys(actions)) {
    if (key.toLowerCase() === lower) return actions[key];
  }
  return null;
}

export function CrewCharacter({
  config,
  behavior,
  position = [0, 0, 0],
  scaleMultiplier = 1,
  accentColor,
  lookAtYaw,
  animationsEnabled,
  motionProfile,
  onBehaviorDone,
}: CrewCharacterProps) {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(config.url);

  // Clone (skeleton-aware) so HMR / multiple mounts never share a rig, and the
  // cached source scene is never mutated.
  const model = useMemo(() => {
    const cloned = cloneSkeleton(scene);

    cloned.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.castShadow = true;
      object.receiveShadow = true;

      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      const tuned = materials.map((source) => {
        const material = source.clone();
        if ("color" in material && material.color instanceof THREE.Color) {
          material.userData.novaBaseColor = `#${material.color.getHexString()}`;
        }
        return material;
      });
      object.material = Array.isArray(object.material) ? tuned : tuned[0];
    });

    return cloned;
  }, [scene]);
  const { actions, mixer } = useAnimations(animations, group);

  // Change palette in place instead of replacing the cloned skeleton. Replacing
  // it invalidated AnimationMixer bindings and left the androids in a T-pose
  // after every world switch.
  useEffect(() => {
    const accent = new THREE.Color(accentColor);
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const materials = Array.isArray(object.material)
        ? object.material
        : [object.material];
      for (const material of materials) {
        if ("color" in material && material.color instanceof THREE.Color) {
          const base = new THREE.Color(
            typeof material.userData.novaBaseColor === "string"
              ? material.userData.novaBaseColor
              : `#${material.color.getHexString()}`,
          );
          const materialName = material.name.toLowerCase();
          const strength =
            config.id === "nova" && materialName === "main"
              ? 0.58
              : materialName.includes("joint")
                ? 0.04
                : config.id === "arlo"
                  ? 0.72
                  : config.id === "mira"
                    ? 0.38
                    : 0.13;
          material.color.copy(base).lerp(accent, strength);
        }
        if (
          "emissive" in material &&
          material.emissive instanceof THREE.Color &&
          /visor|main/i.test(material.name)
        ) {
          material.emissive.copy(accent);
          if ("emissiveIntensity" in material) material.emissiveIntensity = 0.18;
        }
      }
    });
  }, [accentColor, config.id, model]);

  // Use bind-pose measurements recorded in the character registry. Computing a
  // Box3 from a freshly cloned SkinnedMesh produced unstable, animation-pose
  // bounds in browsers (up to 150 world units for a 2-unit robot).
  const { scale, offset } = useMemo(() => {
    return {
      scale: config.modelScale,
      offset: new THREE.Vector3(...config.modelOffset),
    };
  }, [config.modelOffset, config.modelScale]);

  // --- Synthesized-behaviour bookkeeping -------------------------------------
  const synth = useRef<{ behavior: CrewBehavior | null; t: number }>({
    behavior: null,
    t: 0,
  });
  const doneRef = useRef(onBehaviorDone);
  useEffect(() => {
    doneRef.current = onBehaviorDone;
  }, [onBehaviorDone]);

  // Drive the active clip when the behaviour changes.
  useEffect(() => {
    const idle = resolveAction(actions, config.idleClip);
    const target = resolveAction(actions, config.clips[behavior]);
    const oneShot = ONE_SHOT_BEHAVIORS.has(behavior);

    // Base idle is always kept alive underneath.
    if (idle) {
      idle.enabled = true;
      idle.setLoop(THREE.LoopRepeat, Infinity);
      if (!idle.isRunning()) idle.reset().fadeIn(0.3).play();
    }

    if (target && target !== idle) {
      target.reset();
      target.setEffectiveTimeScale(motionProfile.speed);
      if (oneShot) {
        target.setLoop(THREE.LoopOnce, 1);
        target.clampWhenFinished = true;
      } else {
        target.setLoop(THREE.LoopRepeat, Infinity);
      }
      target.fadeIn(0.25).play();
      if (idle && oneShot) idle.crossFadeTo(target, 0.25, false);
      synth.current.behavior = null;
    } else if (!target && behavior !== "idle") {
      // No authored clip → synthesize (transform-based) over idle.
      synth.current = { behavior, t: 0 };
    } else {
      synth.current.behavior = null;
    }

    // Return an authored one-shot to idle when it finishes.
    const onFinished = (e: { action: THREE.AnimationAction }) => {
      if (e.action === target && oneShot) {
        if (idle) idle.reset().fadeIn(0.3).play();
        doneRef.current?.();
      }
    };
    mixer.addEventListener("finished", onFinished);
    return () => {
      mixer.removeEventListener("finished", onFinished);
      if (target && target !== idle && ONE_SHOT_BEHAVIORS.has(behavior)) {
        target.fadeOut(0.25);
      }
    };
  }, [behavior, actions, mixer, config, motionProfile.speed]);

  // When motion is disabled, settle into a natural idle pose ONCE, then freeze.
  useEffect(() => {
    for (const action of Object.values(actions)) {
      action?.setEffectiveTimeScale(animationsEnabled ? motionProfile.speed : 0);
    }
    if (animationsEnabled) return;
    const idle = resolveAction(actions, config.idleClip);
    if (idle) {
      idle.reset().setEffectiveTimeScale(1).play();
      mixer.update(0.4); // advance to a settled frame
      idle.setEffectiveTimeScale(0);
    }
  }, [animationsEnabled, actions, mixer, config, motionProfile.speed]);

  useFrame((_, delta) => {
    const g = group.current;
    const i = inner.current;
    if (!g || !i) return;

    // Smoothly turn to face the look target (kept even when paused so the crew
    // orients toward the focused action without looping motion).
    const targetYaw = config.baseYaw + lookAtYaw;
    g.rotation.y += (targetYaw - g.rotation.y) * Math.min(1, delta * 6);

    if (!animationsEnabled) return; // frozen: no idle bob

    const t = performance.now() / 1000;
    const amp = motionProfile.amplitude;
    let y = Math.sin(t * 1.4) * 0.03 * amp; // gentle idle float
    let rotZ = 0;
    let rotX = 0;
    let extraScale = 0;

    // Advance any synthesized behaviour.
    const sy = synth.current;
    if (sy.behavior) {
      sy.t += delta;
      const dur =
        sy.behavior === "enter" || sy.behavior === "exit" ? 0.8 : 1.1;
      const p = Math.min(1, sy.t / dur);
      switch (sy.behavior) {
        case "celebrate":
          y += Math.sin(p * Math.PI) * 0.35 * amp; // hop
          extraScale = Math.sin(p * Math.PI) * 0.06 * amp;
          break;
        case "wave":
          rotZ = Math.sin(sy.t * 10) * 0.12 * amp * (1 - p); // damped sway
          break;
        case "point":
          rotX = Math.sin(p * Math.PI) * 0.16 * amp; // lean toward target
          break;
        case "enter":
          y += (1 - p) * 0.4;
          extraScale = -(1 - p) * 0.08;
          break;
        case "exit":
          y += p * 0.4;
          extraScale = -p * 0.1;
          break;
      }
      if (p >= 1) {
        const finished = sy.behavior;
        synth.current = { behavior: null, t: 0 };
        if (
          finished &&
          ONE_SHOT_BEHAVIORS.has(finished as CrewBehavior)
        ) {
          doneRef.current?.();
        }
      }
    }

    i.position.set(offset.x, offset.y + y, offset.z);
    i.rotation.set(rotX, 0, rotZ);
    const s = scale * scaleMultiplier * (1 + extraScale);
    i.scale.setScalar(s);
  });

  return (
    <group ref={group} position={position} dispose={null}>
      <group ref={inner}>
        <primitive object={model} />
      </group>
    </group>
  );
}
