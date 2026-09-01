"use client";

import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ContactShadows,
  Float,
  PerspectiveCamera,
  Sparkles,
} from "@react-three/drei";
import * as THREE from "three";
import type { CrewBehavior } from "@/components/crew/characterConfig";
import type { MotionProfile } from "@/lib/worlds/motion";
import type { World } from "@/lib/worlds/types";
import { WorldCast } from "./WorldCast";

export interface WorldCanvasProps {
  world: World;
  behavior: CrewBehavior;
  animationsEnabled: boolean;
  motionProfile: MotionProfile;
  variant: "hero" | "home";
}

export function WorldCanvas(props: WorldCanvasProps) {
  return (
    <Canvas
      aria-hidden="true"
      camera={{ position: [0, 1.35, 6.4], fov: 38, near: 0.1, far: 40 }}
      dpr={[1, 1.6]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      shadows
    >
      <Suspense fallback={null}>
        <WorldScene {...props} />
      </Suspense>
    </Canvas>
  );
}

function WorldScene({
  world,
  behavior,
  animationsEnabled,
  motionProfile,
  variant,
}: WorldCanvasProps) {
  return (
    <>
      <fog attach="fog" args={[world.scene.sky[1], 7, 16]} />
      <ambientLight intensity={world.scene.ambient} />
      <hemisphereLight
        args={[world.scene.keyLight, world.scene.ground, 1.25]}
      />
      <directionalLight
        castShadow
        color={world.scene.keyLight}
        intensity={3.2}
        position={[-3.5, 6, 5]}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={14}
      />
      <pointLight
        color={world.scene.rimLight}
        intensity={18}
        distance={10}
        position={[4, 2.6, -1.5]}
      />
      <pointLight
        color={world.colors.primary}
        intensity={9}
        distance={8}
        position={[-4, 1.5, 2]}
      />

      <CameraRig active={animationsEnabled} variant={variant} />
      <WorldEnvironment world={world} active={animationsEnabled} />
      <WorldCast
        world={world}
        behavior={behavior}
        animationsEnabled={animationsEnabled}
        motionProfile={motionProfile}
        variant={variant}
      />

      <ContactShadows
        position={[0, -0.3, 0]}
        opacity={0.62}
        scale={7}
        blur={2.4}
        far={4.5}
        color={world.scene.ground}
      />
    </>
  );
}

function CameraRig({
  active,
  variant,
}: {
  active: boolean;
  variant: "hero" | "home";
}) {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  const pointer = useThree((state) => state.pointer);
  const target = useMemo(() => new THREE.Vector3(0, 1.05, 0), []);
  const baseZ = variant === "home" ? 6.8 : 6.4;

  useFrame((_, delta) => {
    const camera = cameraRef.current;
    if (!camera) return;
    const x = active ? pointer.x * 0.18 : 0;
    const y = 1.35 + (active ? pointer.y * 0.08 : 0);
    camera.position.x = THREE.MathUtils.damp(camera.position.x, x, 3.5, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, y, 3.5, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, baseZ, 3.5, delta);
    camera.lookAt(target);
  });

  return (
    <PerspectiveCamera
      ref={cameraRef}
      makeDefault
      position={[0, 1.35, baseZ]}
      fov={38}
      near={0.1}
      far={40}
    />
  );
}

function WorldEnvironment({ world, active }: { world: World; active: boolean }) {
  const motif = world.scene.motif;
  const particles = useMemo(
    () =>
      Array.from({ length: 14 }, (_, index) => {
        const angle = index * 2.399;
        const radius = 2.6 + (index % 4) * 0.55;
        return [
          Math.cos(angle) * radius,
          0.4 + ((index * 37) % 19) / 10,
          -1.2 + Math.sin(angle) * 1.8,
        ] as [number, number, number];
      }),
    [],
  );

  return (
    <group>
      <mesh receiveShadow position={[0, -0.42, 0]}>
        <cylinderGeometry args={[2.85, 3.2, 0.28, 64]} />
        <meshStandardMaterial
          color={world.scene.ground}
          metalness={0.42}
          roughness={0.48}
        />
      </mesh>
      <mesh position={[0, -0.27, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.55, 0.035, 12, 96]} />
        <meshStandardMaterial
          color={world.colors.primary}
          emissive={world.colors.primary}
          emissiveIntensity={1.25}
        />
      </mesh>

      {particles.map((position, index) => (
        <Float
          key={index}
          speed={active ? 0.55 + (index % 3) * 0.16 : 0}
          rotationIntensity={active ? 0.35 : 0}
          floatIntensity={active ? 0.35 : 0}
        >
          <WorldMotif3D
            motif={motif}
            position={position}
            color={index % 3 === 0 ? world.colors.accent : world.scene.particles}
            index={index}
          />
        </Float>
      ))}

      <Sparkles
        count={34}
        scale={[8, 4.5, 4]}
        size={active ? 2.2 : 0}
        speed={active ? 0.22 : 0}
        opacity={0.48}
        color={world.scene.particles}
        position={[0, 1.3, -1.5]}
      />
    </group>
  );
}

export function WorldMotif3D({
  motif,
  position,
  color,
  index,
}: {
  motif: World["scene"]["motif"];
  position: [number, number, number];
  color: string;
  index: number;
}) {
  const size = 0.1 + (index % 3) * 0.045;
  const material = (
    <meshStandardMaterial
      color={color}
      emissive={color}
      emissiveIntensity={0.42}
      metalness={0.15}
      roughness={0.48}
    />
  );

  if (motif === "orbits") {
    return (
      <group position={position} rotation={[0.6, index, 0]}>
        <mesh>{<torusGeometry args={[size * 1.8, size * 0.14, 8, 32]} />}{material}</mesh>
        <mesh position={[size * 1.8, 0, 0]}>
          <sphereGeometry args={[size * 0.42, 16, 16]} />
          {material}
        </mesh>
      </group>
    );
  }

  if (motif === "crystals") {
    return (
      <mesh position={position} rotation={[0.2, index, 0.35]}>
        <octahedronGeometry args={[size * 1.35, 0]} />
        {material}
      </mesh>
    );
  }

  if (motif === "gears") {
    return (
      <group position={position} rotation={[1.1, index, 0]}>
        <mesh>
          <torusGeometry args={[size, size * 0.28, 8, 12]} />
          {material}
        </mesh>
        {Array.from({ length: 6 }, (_, tooth) => (
          <mesh
            key={tooth}
            position={[
              Math.cos((tooth / 6) * Math.PI * 2) * size * 1.25,
              Math.sin((tooth / 6) * Math.PI * 2) * size * 1.25,
              0,
            ]}
            rotation={[0, 0, (tooth / 6) * Math.PI * 2]}
          >
            <boxGeometry args={[size * 0.45, size * 0.24, size * 0.28]} />
            {material}
          </mesh>
        ))}
      </group>
    );
  }

  if (motif === "bubbles") {
    return (
      <mesh position={position}>
        <sphereGeometry args={[size, 18, 18]} />
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.2}
          transparent
          opacity={0.55}
          roughness={0.1}
          transmission={0.15}
        />
      </mesh>
    );
  }

  if (motif === "sparks") {
    return (
      <mesh position={position} rotation={[index * 0.4, index, 0.7]}>
        <boxGeometry args={[size * 0.28, size * 2.6, size * 0.28]} />
        {material}
      </mesh>
    );
  }

  if (motif === "shields") {
    return (
      <mesh position={position} rotation={[0.15, index, 0]} scale={[0.8, 1.1, 0.25]}>
        <dodecahedronGeometry args={[size * 1.25, 0]} />
        {material}
      </mesh>
    );
  }

  if (motif === "leaves") {
    return (
      <mesh position={position} rotation={[0.3, index, 0.7]} scale={[0.6, 1.5, 0.2]}>
        <sphereGeometry args={[size, 14, 12]} />
        {material}
      </mesh>
    );
  }

  return (
    <mesh position={position} rotation={[0.2, index, 0.25]}>
      <boxGeometry args={[size * 1.55, size, size * 0.3]} />
      {material}
    </mesh>
  );
}
