"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Line, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { usePrefersReducedMotion } from "@/lib/worlds/useReducedMotion";

export type RobotCatAnimation = "idle" | "wave" | "fly" | "talk";

export interface RobotCat3DProps {
  animation?: RobotCatAnimation;
  active?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Reusable canvas version of the flying blue robot cat. It is deliberately not
 * mounted on a route yet; consumers can place it later without rebuilding the
 * model or its motion system.
 */
export function RobotCat3D({
  animation = "idle",
  active = true,
  className = "",
  ariaLabel = "Animated 3D flying blue robot cat",
}: RobotCat3DProps) {
  const reducedMotion = usePrefersReducedMotion();
  const animate = active && !reducedMotion;

  return (
    <div
      className={`h-[30rem] w-full overflow-hidden rounded-card-lg border border-cyan-300/25 ${className}`}
      style={{
        background:
          "radial-gradient(circle at 50% 26%, rgba(102,220,255,.35), transparent 30%), linear-gradient(180deg, #72d4f4 0%, #c8f3ff 58%, #eafcff 100%)",
      }}
      role="img"
      aria-label={ariaLabel}
    >
      <Canvas
        aria-hidden="true"
        camera={{ position: [0, 1.35, 7.2], fov: 37, near: 0.1, far: 30 }}
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        shadows
      >
        <ambientLight intensity={1.35} />
        <hemisphereLight args={["#ffffff", "#5a9dc0", 1.8]} />
        <directionalLight castShadow position={[-4, 7, 6]} intensity={3.4} color="#fffaf0" />
        <pointLight position={[4, 3, 3]} intensity={18} distance={11} color="#39c9ff" />
        <Sparkles count={22} speed={animate ? 0.25 : 0} size={2.4} scale={[7, 5, 3]} color="#ffffff" />

        <RobotCatModel animation={animation} active={animate} />
        <ContactShadows position={[0, -1.7, 0]} scale={5.4} opacity={0.28} blur={2.6} />
      </Canvas>
    </div>
  );
}

export interface RobotCatModelProps {
  animation?: RobotCatAnimation;
  active?: boolean;
}

/** Model-only export for scenes that already own a React Three Fiber Canvas. */
export function RobotCatModel({ animation = "idle", active = true }: RobotCatModelProps) {
  const root = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Group>(null);
  const wavingArm = useRef<THREE.Group>(null);
  const rotor = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (!root.current || !eyes.current || !mouth.current || !wavingArm.current || !rotor.current) return;

    if (!active) {
      root.current.position.set(0, -0.35, 0);
      root.current.rotation.set(0, 0, 0);
      eyes.current.scale.y = 1;
      mouth.current.scale.y = 1;
      wavingArm.current.rotation.z = animation === "wave" ? 2.35 : 0.42;
      rotor.current.rotation.y = 0;
      return;
    }

    const flying = animation === "fly";
    root.current.position.y = -0.35 + Math.sin(t * (flying ? 2.1 : 1.35)) * (flying ? 0.18 : 0.07);
    root.current.rotation.z = Math.sin(t * 0.85) * (flying ? 0.055 : 0.018);
    root.current.rotation.y = Math.sin(t * 0.55) * 0.045;

    const blinkTime = t % 4.2;
    eyes.current.scale.y = blinkTime < 0.16
      ? THREE.MathUtils.clamp(Math.abs(blinkTime - 0.08) / 0.08, 0.08, 1)
      : 1;

    const armTarget = animation === "wave"
      ? 2.25 + Math.sin(t * 5.8) * 0.28
      : flying
        ? 1.45 + Math.sin(t * 2.2) * 0.08
        : 0.42 + Math.sin(t * 1.4) * 0.04;
    wavingArm.current.rotation.z = THREE.MathUtils.damp(
      wavingArm.current.rotation.z,
      armTarget,
      9,
      delta,
    );

    const talking = animation === "talk";
    mouth.current.scale.y = talking ? 0.82 + Math.abs(Math.sin(t * 7.5)) * 0.35 : 1;
    rotor.current.rotation.y += delta * (flying ? 18 : 5.5);
  });

  return (
    <group ref={root} position={[0, -0.35, 0]} scale={1.08}>
      {/* Tail sits behind the body. */}
      <group position={[-0.78, -0.18, -0.34]} rotation={[0, 0, -0.62]}>
        <mesh position={[0, -0.28, 0]} castShadow>
          <capsuleGeometry args={[0.075, 0.48, 8, 14]} />
          <Toon color="#7c5cff" />
        </mesh>
        <mesh position={[0, -0.61, 0]} castShadow>
          <sphereGeometry args={[0.18, 22, 18]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#2dd4bf" emissiveIntensity={0.6} />
        </mesh>
      </group>

      {/* Body, belly and neck band. */}
      <mesh position={[0, -0.15, 0]} scale={[0.78, 0.95, 0.67]} castShadow receiveShadow>
        <sphereGeometry args={[1, 36, 28]} />
        <Toon color="#7c5cff" />
      </mesh>
      <mesh position={[0, -0.18, 0.58]} scale={[0.57, 0.68, 0.16]} castShadow>
        <sphereGeometry args={[1, 32, 24]} />
        <Toon color="#d9ceff" />
      </mesh>
      <mesh position={[0, 0.64, 0]} castShadow>
        <cylinderGeometry args={[0.7, 0.72, 0.13, 40]} />
        <Toon color="#3b2d8f" />
      </mesh>

      {/* Feet. */}
      <mesh position={[-0.43, -1.02, 0.13]} scale={[0.48, 0.28, 0.58]} castShadow>
        <sphereGeometry args={[1, 28, 20]} />
        <Toon color="#d9ceff" />
      </mesh>
      <mesh position={[0.43, -1.02, 0.13]} scale={[0.48, 0.28, 0.58]} castShadow>
        <sphereGeometry args={[1, 28, 20]} />
        <Toon color="#d9ceff" />
      </mesh>

      {/* Left arm. */}
      <group position={[-0.66, 0.35, 0]} rotation={[0, 0, -0.58]}>
        <mesh position={[0, -0.43, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.56, 10, 20]} />
          <Toon color="#7c5cff" />
        </mesh>
        <mesh position={[0, -0.83, 0]} castShadow>
          <sphereGeometry args={[0.27, 24, 18]} />
          <Toon color="#d9ceff" />
        </mesh>
      </group>

      {/* Right arm is the animation pivot for wave and fly modes. */}
      <group ref={wavingArm} position={[0.66, 0.35, 0]} rotation={[0, 0, 0.42]}>
        <mesh position={[0, -0.43, 0]} castShadow>
          <capsuleGeometry args={[0.18, 0.56, 10, 20]} />
          <Toon color="#7c5cff" />
        </mesh>
        <mesh position={[0, -0.83, 0]} castShadow>
          <sphereGeometry args={[0.27, 24, 18]} />
          <Toon color="#d9ceff" />
        </mesh>
      </group>

      {/* Head, pointed ears and dark visor face. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.55, 2.2, 0]} rotation={[0, 0, side * -0.38]} castShadow>
          <coneGeometry args={[0.3, 0.62, 4]} />
          <Toon color="#7c5cff" />
        </mesh>
      ))}
      <mesh position={[0, 1.38, 0]} scale={[1.04, 1, 0.92]} castShadow receiveShadow>
        <sphereGeometry args={[1, 42, 32]} />
        <Toon color="#7c5cff" />
      </mesh>
      <mesh position={[0, 1.25, 0.65]} scale={[0.82, 0.76, 0.27]} castShadow>
        <sphereGeometry args={[1, 38, 28]} />
        <meshPhysicalMaterial color="#1b1640" roughness={0.15} clearcoat={1} />
      </mesh>

      {/* Eyes blink together. */}
      <group ref={eyes}>
        <Eye position={[-0.19, 1.83, 0.91]} pupilX={0.035} />
        <Eye position={[0.19, 1.83, 0.91]} pupilX={-0.035} />
      </group>

      {/* Nose, centre line, whiskers and animated mouth. */}
      <mesh position={[0, 1.55, 1.01]} castShadow>
        <sphereGeometry args={[0.1, 20, 16]} />
        <meshStandardMaterial color="#f9a8d4" emissive="#f9a8d4" emissiveIntensity={0.35} />
      </mesh>
            <Whiskers />
      <group ref={mouth} position={[0, 1.02, 0.92]}>
        <mesh position={[0, 0.12, 0.02]} scale={[0.22, 0.09, 0.05]}>
          <sphereGeometry args={[1, 24, 16]} />
          <meshStandardMaterial color="#2dd4bf" emissive="#2dd4bf" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* Glowing star badge on the chest. */}
      <mesh position={[0, 0.15, 0.7]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.06, 5]} />
        <meshStandardMaterial color="#fde68a" emissive="#fbbf24" emissiveIntensity={0.7} />
      </mesh>

      {/* Antenna with a spinning halo. */}
      <group position={[0, 2.42, 0]}>
        <mesh position={[0, 0.16, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.045, 0.34, 18]} />
          <meshStandardMaterial color="#3b2d8f" />
        </mesh>
        <group ref={rotor} position={[0, 0.38, 0]}>
          <mesh>
            <sphereGeometry args={[0.1, 20, 16]} />
            <meshStandardMaterial color="#2dd4bf" emissive="#2dd4bf" emissiveIntensity={0.9} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.025, 10, 40]} />
            <meshStandardMaterial color="#2dd4bf" emissive="#2dd4bf" emissiveIntensity={0.6} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

function Eye({ position, pupilX }: { position: [number, number, number]; pupilX: number }) {
  return (
    <group position={position}>
      <mesh scale={[0.23, 0.34, 0.15]} castShadow>
        <sphereGeometry args={[1, 28, 22]} />
        <Toon color="#ffffff" />
      </mesh>
      <mesh position={[pupilX, -0.025, 0.145]} scale={[0.07, 0.13, 0.05]}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color="#11131a" roughness={0.22} />
      </mesh>
      <mesh position={[pupilX + 0.012, 0.015, 0.192]} scale={[0.018, 0.034, 0.012]}>
        <sphereGeometry args={[1, 12, 10]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

function Whiskers() {
  const lines: Array<[[number, number, number], [number, number, number]]> = [
    [[-0.16, 1.37, 1], [-0.78, 1.5, 0.88]],
    [[-0.17, 1.29, 1.01], [-0.82, 1.28, 0.91]],
    [[-0.16, 1.2, 1], [-0.76, 1.06, 0.88]],
    [[0.16, 1.37, 1], [0.78, 1.5, 0.88]],
    [[0.17, 1.29, 1.01], [0.82, 1.28, 0.91]],
    [[0.16, 1.2, 1], [0.76, 1.06, 0.88]],
  ];

  return (
    <group>
      {lines.map((points, index) => (
        <Line key={index} points={points} color="#7ef0e0" lineWidth={1.7} />
      ))}
    </group>
  );
}

function Toon({ color }: { color: string }) {
  return <meshToonMaterial color={color} />;
}
