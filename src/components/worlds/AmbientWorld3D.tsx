"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { detectWebGL } from "@/components/crew/webgl";
import { useWorld } from "@/components/worlds/WorldProvider";
import { WorldMotif3D } from "@/components/worlds/WorldCanvas";
import type { World } from "@/lib/worlds/types";

const subscribeOnce = () => () => undefined;

/**
 * A low-cost, theme-aware 3D atmosphere behind the full application.
 * It contains no controls and never intercepts pointer or keyboard input.
 */
export function AmbientWorld3D() {
  const { world, animationsEnabled } = useWorld();
  const webgl = useSyncExternalStore(subscribeOnce, detectWebGL, () => false);

  if (!webgl) return null;

  return (
    <div
      aria-hidden="true"
      className="nova-ambient-3d pointer-events-none fixed inset-0 z-0"
    >
      <Canvas
        camera={{ position: [0, 0, 9], fov: 46, near: 0.1, far: 40 }}
        dpr={[0.75, 1.1]}
        frameloop={animationsEnabled ? "always" : "demand"}
        gl={{
          alpha: true,
          antialias: true,
          powerPreference: "high-performance",
        }}
      >
        <ambientLight intensity={world.scene.ambient * 0.78} />
        <hemisphereLight
          args={[world.scene.keyLight, world.scene.ground, 0.85]}
        />
        <pointLight
          color={world.scene.rimLight}
          intensity={15}
          distance={18}
          position={[6, 3, 3]}
        />
        <pointLight
          color={world.colors.primary}
          intensity={11}
          distance={16}
          position={[-6, -1, 2]}
        />
        <AmbientScene world={world} active={animationsEnabled} />
      </Canvas>
    </div>
  );
}

function AmbientScene({ world, active }: { world: World; active: boolean }) {
  const rig = useRef<THREE.Group>(null);
  const orbitA = useRef<THREE.Mesh>(null);
  const orbitB = useRef<THREE.Mesh>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const scroll = useRef(0);
  const positions = useMemo(
    () =>
      Array.from({ length: 18 }, (_, index) => {
        const column = index % 6;
        const row = Math.floor(index / 6);
        return [
          -7.4 + column * 3.05 + (row % 2) * 0.7,
          3.6 - row * 3.55 + ((index * 17) % 5) * 0.16,
          -3.5 - (index % 4) * 1.25,
        ] as [number, number, number];
      }),
    [],
  );

  useEffect(() => {
    if (!active) return;
    const onPointerMove = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      scroll.current = window.scrollY;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, [active]);

  useFrame((state, delta) => {
    if (!rig.current || !orbitA.current || !orbitB.current || !active) return;
    const t = state.clock.elapsedTime;
    rig.current.rotation.y = THREE.MathUtils.damp(
      rig.current.rotation.y,
      pointer.current.x * 0.08 + Math.sin(t * 0.08) * 0.025,
      2.2,
      delta,
    );
    rig.current.rotation.x = THREE.MathUtils.damp(
      rig.current.rotation.x,
      pointer.current.y * 0.035,
      2.2,
      delta,
    );
    rig.current.position.y = THREE.MathUtils.damp(
      rig.current.position.y,
      Math.min(scroll.current * 0.00065, 0.7),
      1.8,
      delta,
    );
    orbitA.current.rotation.z += delta * 0.035;
    orbitA.current.rotation.x += delta * 0.018;
    orbitB.current.rotation.z -= delta * 0.026;
    orbitB.current.rotation.y += delta * 0.014;
  });

  return (
    <group ref={rig}>
      <mesh ref={orbitA} position={[4.9, 2.5, -7]} rotation={[0.8, 0.2, 0]}>
        <torusGeometry args={[2.8, 0.025, 10, 120]} />
        <meshStandardMaterial
          color={world.colors.primary}
          emissive={world.colors.primary}
          emissiveIntensity={1.4}
          transparent
          opacity={0.52}
        />
      </mesh>
      <mesh ref={orbitB} position={[-5.2, -2.4, -8]} rotation={[1.1, 0.4, 0.4]}>
        <torusGeometry args={[2.3, 0.035, 10, 100]} />
        <meshStandardMaterial
          color={world.colors.accent}
          emissive={world.colors.accent}
          emissiveIntensity={1.15}
          transparent
          opacity={0.42}
        />
      </mesh>

      {positions.map((position, index) => (
        <WorldMotif3D
          key={`${world.id}-${index}`}
          motif={world.scene.motif}
          position={position}
          color={index % 3 === 0 ? world.colors.accent : world.scene.particles}
          index={index + 2}
        />
      ))}

      <mesh position={[5.6, -3.7, -9]} scale={[2.2, 2.2, 2.2]}>
        <icosahedronGeometry args={[1, 2]} />
        <meshPhysicalMaterial
          color={world.scene.rimLight}
          emissive={world.scene.rimLight}
          emissiveIntensity={0.16}
          roughness={0.18}
          metalness={0.18}
          transparent
          opacity={0.16}
          wireframe
        />
      </mesh>

      <Sparkles
        count={42}
        scale={[15, 9, 8]}
        size={active ? 1.8 : 0}
        speed={active ? 0.12 : 0}
        opacity={0.48}
        color={world.scene.particles}
        position={[0, 0, -5]}
      />
    </group>
  );
}
