"use client";

import type { ReactNode } from "react";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Float, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { CrewBehavior } from "@/components/crew/characterConfig";
import type { MotionProfile } from "@/lib/worlds/motion";
import type { World } from "@/lib/worlds/types";

interface WorldCastProps {
  world: World;
  behavior: CrewBehavior;
  animationsEnabled: boolean;
  motionProfile: MotionProfile;
  variant: "hero" | "home";
}

interface ActorProps {
  children: ReactNode;
  position: [number, number, number];
  behavior: CrewBehavior;
  active: boolean;
  motion: MotionProfile;
  phase?: number;
  scale?: number;
  mode?: "bounce" | "float" | "drive" | "sway";
}

/** Shared motion controller only. Every world supplies completely different geometry. */
function Actor({
  children,
  position,
  behavior,
  active,
  motion,
  phase = 0,
  scale = 1,
  mode = "bounce",
}: ActorProps) {
  const ref = useRef<THREE.Group>(null);

  useFrame((state) => {
    const group = ref.current;
    if (!group) return;
    const t = state.clock.elapsedTime + phase;
    const lively = motion.amplitude;
    const greeting = behavior === "wave" || behavior === "point";
    const celebrating = behavior === "celebrate";
    const thinking = behavior === "think";

    if (!active) {
      group.position.set(...position);
      group.rotation.set(0, 0, 0);
      group.scale.setScalar(scale);
      return;
    }

    const idle = Math.sin(t * motion.speed * 1.65) * 0.025 * lively;
    const hop = celebrating
      ? Math.abs(Math.sin(t * 4.6)) * 0.16 * lively
      : 0;
    const travel = mode === "drive" ? Math.sin(t * 0.72) * 0.23 : 0;
    const float = mode === "float" ? Math.sin(t * 1.15) * 0.1 * lively : 0;
    group.position.set(position[0] + travel, position[1] + idle + hop + float, position[2]);
    group.rotation.y = greeting ? Math.sin(t * 4.8) * 0.12 * lively : 0;
    group.rotation.z =
      mode === "sway" || greeting
        ? Math.sin(t * (greeting ? 5 : 1.6)) * (greeting ? 0.07 : 0.025) * lively
        : thinking
          ? -0.04
          : 0;
    const pulse = celebrating ? 1 + Math.sin(t * 5) * 0.025 : 1;
    group.scale.setScalar(scale * pulse);
  });

  return <group ref={ref}>{children}</group>;
}

function Toon({ color, emissive }: { color: string; emissive?: string }) {
  return (
    <meshToonMaterial
      color={color}
      emissive={emissive ?? "#000000"}
      emissiveIntensity={emissive ? 0.45 : 0}
    />
  );
}

function Eye({ position }: { position: [number, number, number] }) {
  return (
    <mesh position={position}>
      <sphereGeometry args={[0.055, 14, 12]} />
      <meshStandardMaterial color="#06101c" roughness={0.25} />
    </mesh>
  );
}

export function WorldCast(props: WorldCastProps) {
  const scale = props.variant === "home" ? 0.84 : 1;

  return (
    <group position={[0, props.variant === "home" ? -0.2 : -0.27, 0]} scale={scale}>
      {props.world.id === "cosmic-crew" ? <CosmicCrew {...props} /> : null}
      {props.world.id === "invention-station" ? <InventionCrew {...props} /> : null}
      {props.world.id === "starfall-kingdom" ? <StarfallCrew {...props} /> : null}
      {props.world.id === "mischief-mansion" ? <MischiefCrew {...props} /> : null}
      {props.world.id === "turbo-makers" ? <TurboCrew {...props} /> : null}
      {props.world.id === "future-guardians" ? <GuardianCrew {...props} /> : null}
      {props.world.id === "wildworld-rescue" ? <WildworldCrew {...props} /> : null}
      {props.world.id === "panelverse" ? <PanelverseCrew {...props} /> : null}
    </group>
  );
}

function CosmicCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.92, 0, 0.12]} phase={0.3} scale={0.88}>
        <Astronaut suit="#f4f7ff" accent={props.world.colors.primary} patch="#ff6b6b" />
      </Actor>
      <Actor {...common} position={[0.42, 0.03, 0.35]} phase={1.2} scale={0.94}>
        <Astronaut suit="#d9d4ff" accent={props.world.colors.accent} patch="#ffd23f" />
      </Actor>
      <Actor {...common} position={[1.48, 0.18, 0.05]} phase={2.1} scale={0.78} mode="float">
        <AlienScout color="#65e6c4" accent="#ffe66d" />
      </Actor>
      <CosmicSet active={props.animationsEnabled} primary={props.world.colors.primary} />
    </group>
  );
}

function Astronaut({ suit, accent, patch }: { suit: string; accent: string; patch: string }) {
  return (
    <group>
      <RoundedBox args={[0.62, 0.7, 0.38]} radius={0.12} smoothness={4} position={[0, 0.93, 0]} castShadow>
        <Toon color={suit} />
      </RoundedBox>
      <RoundedBox args={[0.48, 0.17, 0.405]} radius={0.04} smoothness={3} position={[0, 1.02, 0.02]}>
        <Toon color={accent} emissive={accent} />
      </RoundedBox>
      <mesh position={[0, 1.56, 0]} castShadow>
        <sphereGeometry args={[0.38, 28, 22]} />
        <meshPhysicalMaterial color="#dcefff" transparent opacity={0.36} roughness={0.08} metalness={0.12} />
      </mesh>
      <mesh position={[0, 1.55, 0.075]} scale={[1, 0.7, 0.62]}>
        <sphereGeometry args={[0.29, 24, 18]} />
        <meshStandardMaterial color="#13223b" metalness={0.72} roughness={0.18} />
      </mesh>
      <mesh position={[0, 1.34, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.29, 0.035, 10, 32]} />
        <Toon color={accent} emissive={accent} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.42, 0.98, 0]} rotation={[0, 0, side * -0.13]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <capsuleGeometry args={[0.115, 0.42, 8, 14]} />
            <Toon color={suit} />
          </mesh>
          <mesh position={[0, -0.4, 0]}>
            <sphereGeometry args={[0.13, 16, 12]} />
            <Toon color={accent} />
          </mesh>
        </group>
      ))}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.19, 0.35, 0]}>
          <mesh>
            <capsuleGeometry args={[0.14, 0.42, 8, 14]} />
            <Toon color={suit} />
          </mesh>
          <RoundedBox args={[0.3, 0.16, 0.42]} radius={0.05} smoothness={2} position={[0, -0.31, 0.05]}>
            <Toon color="#253450" />
          </RoundedBox>
        </group>
      ))}
      <RoundedBox args={[0.48, 0.62, 0.18]} radius={0.08} smoothness={3} position={[0, 0.98, -0.28]}>
        <Toon color="#738099" />
      </RoundedBox>
      <mesh position={[0.18, 1.08, 0.225]}>
        <circleGeometry args={[0.06, 18]} />
        <Toon color={patch} emissive={patch} />
      </mesh>
    </group>
  );
}

function AlienScout({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.76, 0]} scale={[0.78, 1, 0.7]} castShadow>
        <sphereGeometry args={[0.42, 24, 18]} />
        <Toon color={color} />
      </mesh>
      <mesh position={[0, 1.28, 0]} scale={[1.1, 0.82, 0.78]} castShadow>
        <sphereGeometry args={[0.42, 24, 18]} />
        <Toon color={color} />
      </mesh>
      <Eye position={[-0.14, 1.33, 0.34]} />
      <Eye position={[0.14, 1.33, 0.34]} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.19, 1.64, 0]} rotation={[0, 0, side * -0.28]}>
          <mesh>
            <cylinderGeometry args={[0.025, 0.025, 0.35, 10]} />
            <Toon color={color} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.07, 12, 10]} />
            <Toon color={accent} emissive={accent} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.71, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.18, 0.035, 8, 22, Math.PI]} />
        <Toon color={accent} />
      </mesh>
    </group>
  );
}

function CosmicSet({ active, primary }: { active: boolean; primary: string }) {
  const orbit = useRef<THREE.Group>(null);
  const telescope = useRef<THREE.Group>(null);
  const rocket = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!active) return;
    if (orbit.current) orbit.current.rotation.y += delta * 0.26;
    if (telescope.current) telescope.current.rotation.z = -0.23 + Math.sin(state.clock.elapsedTime * 0.45) * 0.13;
    if (rocket.current) {
      rocket.current.position.x = -2.45 + ((state.clock.elapsedTime * 0.3) % 5.1);
      rocket.current.position.y = 2.25 + Math.sin(state.clock.elapsedTime) * 0.12;
    }
  });
  return (
    <group>
      <group ref={orbit} position={[0, 1.55, -2.4]} rotation={[0.2, 0, 0.1]}>
        <mesh>
          <torusGeometry args={[2.25, 0.018, 8, 96]} />
          <Toon color={primary} emissive={primary} />
        </mesh>
        <mesh position={[2.25, 0, 0]}>
          <sphereGeometry args={[0.34, 20, 16]} />
          <Toon color="#ff8f70" />
        </mesh>
        <mesh position={[-1.4, 0.25, 1.78]}>
          <sphereGeometry args={[0.22, 18, 14]} />
          <Toon color="#8ee3ff" />
        </mesh>
      </group>
      <group ref={telescope} position={[2.15, 0.18, -0.6]} rotation={[0, -0.45, -0.23]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.16, 0.22, 0.95, 18]} />
          <Toon color="#c8d4e8" />
        </mesh>
        <mesh position={[-0.48, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.21, 0.21, 0.1, 18]} />
          <Toon color={primary} emissive={primary} />
        </mesh>
        <group position={[0.12, -0.62, 0]} rotation={[0, 0, 0.23]}>
          {[-0.24, 0.24].map((x) => (
            <mesh key={x} position={[x, -0.35, 0]} rotation={[0, 0, x > 0 ? -0.25 : 0.25]}>
              <cylinderGeometry args={[0.035, 0.05, 0.75, 10]} />
              <Toon color="#75829b" />
            </mesh>
          ))}
        </group>
      </group>
      <group ref={rocket} position={[-2.45, 2.25, -1.7]} rotation={[0, 0, -Math.PI / 2]} scale={0.42}>
        <mesh>
          <capsuleGeometry args={[0.26, 0.72, 10, 18]} />
          <Toon color="#f4f7ff" />
        </mesh>
        <mesh position={[0, 0.6, 0]}>
          <coneGeometry args={[0.28, 0.48, 18]} />
          <Toon color="#ff6b6b" />
        </mesh>
        <mesh position={[0, -0.62, 0]}>
          <coneGeometry args={[0.18, 0.48, 16]} />
          <meshStandardMaterial color="#ffd23f" emissive="#ff6b35" emissiveIntensity={1.4} />
        </mesh>
      </group>
    </group>
  );
}

function InventionCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.72, 0, 0.3]} scale={1.02}>
        <InventorBot primary={props.world.colors.primary} accent={props.world.colors.accent} />
      </Actor>
      <Actor {...common} position={[0.85, 0.08, 0.05]} phase={1.6} scale={0.84} mode="sway">
        <WorkshopMech primary="#58d6c3" accent="#ffb52e" />
      </Actor>
      <Actor {...common} position={[1.75, 1.25, -0.15]} phase={0.8} scale={0.66} mode="float">
        <WorkshopDrone color="#ffd166" accent="#2dd4bf" />
      </Actor>
      <InventionSet active={props.animationsEnabled} />
    </group>
  );
}

function InventorBot({ primary, accent }: { primary: string; accent: string }) {
  return (
    <group>
      <RoundedBox args={[0.72, 0.72, 0.48]} radius={0.14} smoothness={4} position={[0, 0.82, 0]} castShadow>
        <Toon color="#d9e3ea" />
      </RoundedBox>
      <RoundedBox args={[0.86, 0.52, 0.5]} radius={0.16} smoothness={4} position={[0, 1.42, 0]} castShadow>
        <Toon color={primary} />
      </RoundedBox>
      <RoundedBox args={[0.58, 0.26, 0.05]} radius={0.08} smoothness={3} position={[0, 1.45, 0.275]}>
        <Toon color="#15253a" emissive="#15253a" />
      </RoundedBox>
      <Eye position={[-0.18, 1.47, 0.31]} />
      <Eye position={[0.18, 1.47, 0.31]} />
      <mesh position={[0, 0.78, 0.27]}>
        <circleGeometry args={[0.16, 20]} />
        <Toon color={accent} emissive={accent} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.52, 0.9, 0]} rotation={[0, 0, side * -0.18]}>
          <mesh><capsuleGeometry args={[0.08, 0.42, 8, 12]} /><Toon color="#8899a8" /></mesh>
          <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.12, 0.045, 8, 16, Math.PI * 1.55]} />
            <Toon color={side > 0 ? primary : accent} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.23, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.22, 24]} />
        <Toon color="#405263" />
      </mesh>
    </group>
  );
}

function WorkshopMech({ primary, accent }: { primary: string; accent: string }) {
  return (
    <group>
      <RoundedBox args={[0.85, 0.92, 0.52]} radius={0.12} smoothness={3} position={[0, 0.75, 0]} castShadow>
        <Toon color="#33475a" />
      </RoundedBox>
      <RoundedBox args={[0.68, 0.5, 0.56]} radius={0.1} smoothness={3} position={[0, 1.47, 0]}>
        <Toon color={primary} />
      </RoundedBox>
      <Eye position={[-0.15, 1.5, 0.31]} />
      <Eye position={[0.15, 1.5, 0.31]} />
      <mesh position={[0, 0.76, 0.29]}>
        <circleGeometry args={[0.19, 24]} />
        <Toon color={accent} emissive={accent} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.6, 0.92, 0]} rotation={[0, 0, side * -0.25]}>
          <mesh><capsuleGeometry args={[0.1, 0.5, 8, 12]} /><Toon color="#688094" /></mesh>
          <mesh position={[0, -0.36, 0]}><boxGeometry args={[0.28, 0.16, 0.24]} /><Toon color={accent} /></mesh>
        </group>
      ))}
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.14, 0]}>
          <cylinderGeometry args={[0.12, 0.15, 0.42, 14]} />
          <Toon color="#506678" />
        </mesh>
      ))}
    </group>
  );
}

function WorkshopDrone({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <RoundedBox args={[0.74, 0.32, 0.42]} radius={0.12} smoothness={3}>
        <Toon color={color} />
      </RoundedBox>
      <Eye position={[-0.15, 0.02, 0.23]} />
      <Eye position={[0.15, 0.02, 0.23]} />
      {[-0.48, 0.48].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.2, 0.025, 8, 28]} /><Toon color={accent} emissive={accent} /></mesh>
        </group>
      ))}
    </group>
  );
}

function InventionSet({ active }: { active: boolean }) {
  const gears = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!active || !gears.current) return;
    gears.current.rotation.z += delta * 0.45;
  });
  return (
    <group>
      <group ref={gears} position={[-2.2, 1.55, -1.2]} rotation={[0, 0, 0.2]}>
        <Gear radius={0.52} color="#f5a524" />
        <group position={[0.82, -0.5, 0]} scale={0.62}><Gear radius={0.52} color="#2dd4bf" /></group>
      </group>
      <RoundedBox args={[1.5, 0.18, 0.65]} radius={0.08} smoothness={2} position={[1.65, 0.12, -0.8]}>
        <Toon color="#44566c" />
      </RoundedBox>
      {[-0.45, 0, 0.45].map((x) => (
        <mesh key={x} position={[1.65 + x, 0.24, -0.8]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.12, 0.12, 0.65, 16]} />
          <Toon color="#9aabba" />
        </mesh>
      ))}
    </group>
  );
}

function Gear({ radius, color }: { radius: number; color: string }) {
  return (
    <group>
      <mesh><torusGeometry args={[radius, radius * 0.22, 10, 18]} /><Toon color={color} /></mesh>
      {Array.from({ length: 10 }, (_, index) => {
        const angle = (index / 10) * Math.PI * 2;
        return (
          <mesh key={index} position={[Math.cos(angle) * radius * 1.18, Math.sin(angle) * radius * 1.18, 0]} rotation={[0, 0, angle]}>
            <boxGeometry args={[radius * 0.25, radius * 0.18, radius * 0.26]} />
            <Toon color={color} />
          </mesh>
        );
      })}
    </group>
  );
}

function StarfallCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.72, 0, 0.32]} scale={0.92} mode="sway">
        <RoyalInventor primary={props.world.colors.primary} accent={props.world.colors.accent} />
      </Actor>
      <Actor {...common} position={[0.82, 0.02, 0.25]} phase={1.1} scale={0.92}>
        <DragonCompanion color="#a879ff" accent="#66f2d5" />
      </Actor>
      <StarfallSet active={props.animationsEnabled} primary={props.world.colors.primary} />
    </group>
  );
}

function RoyalInventor({ primary, accent }: { primary: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 1.42, 0]} castShadow><sphereGeometry args={[0.31, 22, 18]} /><Toon color="#9b684c" /></mesh>
      <mesh position={[0, 1.22, 0.18]}><torusGeometry args={[0.23, 0.05, 10, 24]} /><Toon color={accent} /></mesh>
      <Eye position={[-0.11, 1.46, 0.28]} /><Eye position={[0.11, 1.46, 0.28]} />
      <mesh position={[0, 1.82, 0]}><cylinderGeometry args={[0.27, 0.34, 0.18, 6]} /><Toon color={primary} /></mesh>
      {[-0.18, 0, 0.18].map((x, index) => (
        <mesh key={x} position={[x, 2.01 + (index === 1 ? 0.08 : 0), 0]}><coneGeometry args={[0.085, 0.36, 5]} /><Toon color={primary} /></mesh>
      ))}
      <mesh position={[0, 0.83, 0]} scale={[0.9, 1.1, 0.62]} castShadow><capsuleGeometry args={[0.31, 0.62, 10, 18]} /><Toon color="#46317d" /></mesh>
      <mesh position={[0, 0.82, 0.31]}><circleGeometry args={[0.16, 6]} /><Toon color={primary} emissive={primary} /></mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.42, 0.88, 0]} rotation={[0, 0, side * -0.17]}><capsuleGeometry args={[0.08, 0.48, 8, 12]} /><Toon color="#6a4eb0" /></mesh>
      ))}
      <mesh position={[0, 0.84, -0.32]} rotation={[-0.15, 0, 0]}><coneGeometry args={[0.48, 1.25, 8, 1, true]} /><meshToonMaterial color={accent} side={THREE.DoubleSide} /></mesh>
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}><capsuleGeometry args={[0.11, 0.36, 8, 12]} /><Toon color="#2d2455" /></mesh>
      ))}
    </group>
  );
}

function DragonCompanion({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.75, 0]} scale={[1.1, 0.82, 0.78]} castShadow><sphereGeometry args={[0.48, 22, 16]} /><Toon color={color} /></mesh>
      <mesh position={[-0.18, 1.28, 0.16]} scale={[0.9, 0.78, 0.82]} castShadow><sphereGeometry args={[0.36, 20, 16]} /><Toon color={color} /></mesh>
      <mesh position={[-0.18, 1.18, 0.48]} scale={[0.9, 0.55, 1]}><sphereGeometry args={[0.24, 18, 14]} /><Toon color="#744fd1" /></mesh>
      <Eye position={[-0.3, 1.37, 0.42]} /><Eye position={[-0.06, 1.37, 0.42]} />
      {[-0.34, -0.05].map((x) => (
        <mesh key={x} position={[x, 1.68, 0.05]} rotation={[0.1, 0, x < -0.2 ? -0.18 : 0.18]}><coneGeometry args={[0.09, 0.38, 7]} /><Toon color={accent} /></mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.48, 1.02, -0.12]} rotation={[0.25, side * 0.3, side * -0.62]} scale={[0.55, 1.3, 0.18]}>
          <coneGeometry args={[0.48, 1.05, 3]} /><meshToonMaterial color={accent} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group position={[0.52, 0.62, -0.08]} rotation={[0, 0, -0.65]}>
        <mesh><capsuleGeometry args={[0.12, 0.55, 8, 12]} /><Toon color={color} /></mesh>
        <mesh position={[0, -0.42, 0]}><coneGeometry args={[0.14, 0.52, 10]} /><Toon color={accent} /></mesh>
      </group>
      {[-0.24, 0.24].map((x) => (
        <mesh key={x} position={[x, 0.22, 0.08]}><capsuleGeometry args={[0.1, 0.34, 8, 12]} /><Toon color="#6841ba" /></mesh>
      ))}
    </group>
  );
}

function StarfallSet({ active, primary }: { active: boolean; primary: string }) {
  const crystals = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (active && crystals.current) crystals.current.rotation.y += delta * 0.22;
  });
  return (
    <group>
      <group position={[-2.1, 0.15, -1.45]}>
        {[-0.55, 0, 0.55].map((x, index) => (
          <group key={x} position={[x, 0, index === 1 ? -0.15 : 0]}>
            <mesh position={[0, 0.75 + index * 0.12, 0]}><cylinderGeometry args={[0.32, 0.42, 1.5 + index * 0.25, 6]} /><Toon color="#5b4591" /></mesh>
            <mesh position={[0, 1.65 + index * 0.22, 0]}><coneGeometry args={[0.42, 0.7, 6]} /><Toon color={primary} /></mesh>
          </group>
        ))}
      </group>
      <group ref={crystals} position={[2.1, 1.2, -0.9]}>
        {[0, 1, 2].map((index) => (
          <Float key={index} speed={active ? 1 : 0} floatIntensity={active ? 0.35 : 0}>
            <mesh position={[Math.cos(index * 2.1) * 0.6, Math.sin(index) * 0.35, Math.sin(index * 2.1) * 0.6]}>
              <octahedronGeometry args={[0.2 + index * 0.04, 0]} /><Toon color={index % 2 ? "#e879f9" : primary} emissive={index % 2 ? "#e879f9" : primary} />
            </mesh>
          </Float>
        ))}
      </group>
    </group>
  );
}

function MischiefCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.72, 0, 0.35]} scale={0.96} mode="sway">
        <Raccoon color="#8792a2" accent={props.world.colors.primary} />
      </Actor>
      <Actor {...common} position={[0.72, 0, 0.3]} phase={1.5} scale={0.95}>
        <Squirrel color="#d87835" accent={props.world.colors.accent} />
      </Actor>
      <MansionSet active={props.animationsEnabled} primary={props.world.colors.primary} />
    </group>
  );
}

function Raccoon({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.7, 0]} scale={[0.8, 1.05, 0.75]} castShadow><sphereGeometry args={[0.43, 22, 16]} /><Toon color={color} /></mesh>
      <mesh position={[0, 1.32, 0.04]} castShadow><sphereGeometry args={[0.42, 22, 16]} /><Toon color={color} /></mesh>
      {[-0.26, 0.26].map((x) => (
        <mesh key={x} position={[x, 1.66, 0]} rotation={[0, 0, x < 0 ? -0.25 : 0.25]}><coneGeometry args={[0.18, 0.38, 12]} /><Toon color="#3a4654" /></mesh>
      ))}
      <mesh position={[0, 1.37, 0.34]} scale={[1.35, 0.55, 0.25]}><sphereGeometry args={[0.31, 20, 14]} /><Toon color="#303a46" /></mesh>
      <Eye position={[-0.14, 1.4, 0.43]} /><Eye position={[0.14, 1.4, 0.43]} />
      <mesh position={[0, 1.23, 0.45]}><sphereGeometry args={[0.08, 14, 10]} /><Toon color="#10151b" /></mesh>
      <mesh position={[0, 0.78, 0.33]} scale={[1, 1.25, 0.2]}><sphereGeometry args={[0.23, 16, 14]} /><Toon color={accent} /></mesh>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.18, 0.02]}><capsuleGeometry args={[0.11, 0.3, 8, 12]} /><Toon color="#3a4654" /></mesh>
      ))}
      <group position={[0.48, 0.72, -0.12]} rotation={[0.4, 0.15, -0.65]}>
        {[0, 1, 2, 3].map((index) => (
          <mesh key={index} position={[0, index * 0.18, 0]} scale={[1, 1.2, 1]}><sphereGeometry args={[0.16 - index * 0.012, 14, 10]} /><Toon color={index % 2 ? "#303a46" : color} /></mesh>
        ))}
      </group>
    </group>
  );
}

function Squirrel({ color, accent }: { color: string; accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.68, 0]} scale={[0.75, 1.05, 0.72]} castShadow><sphereGeometry args={[0.43, 22, 16]} /><Toon color={color} /></mesh>
      <mesh position={[0, 1.28, 0.08]} castShadow><sphereGeometry args={[0.38, 22, 16]} /><Toon color={color} /></mesh>
      {[-0.25, 0.25].map((x) => (
        <mesh key={x} position={[x, 1.65, 0]} rotation={[0, 0, x < 0 ? -0.22 : 0.22]}><coneGeometry args={[0.13, 0.46, 10]} /><Toon color={color} /></mesh>
      ))}
      <Eye position={[-0.13, 1.35, 0.36]} /><Eye position={[0.13, 1.35, 0.36]} />
      <mesh position={[0, 1.2, 0.43]}><sphereGeometry args={[0.07, 14, 10]} /><Toon color="#2b1910" /></mesh>
      <mesh position={[0, 0.72, 0.34]} scale={[1, 1.25, 0.2]}><sphereGeometry args={[0.2, 16, 14]} /><Toon color="#ffd0a1" /></mesh>
      <group position={[0.48, 0.96, -0.25]}>
        <mesh position={[0, 0.18, 0]} scale={[0.9, 1.3, 0.75]}><sphereGeometry args={[0.44, 22, 16]} /><Toon color={accent} /></mesh>
        <mesh position={[0.15, 0.66, 0]} scale={[0.75, 1.2, 0.68]}><sphereGeometry args={[0.34, 20, 16]} /><Toon color={color} /></mesh>
      </group>
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} position={[x, 0.16, 0.05]}><capsuleGeometry args={[0.095, 0.28, 8, 12]} /><Toon color="#6f381f" /></mesh>
      ))}
    </group>
  );
}

function MansionSet({ active, primary }: { active: boolean; primary: string }) {
  const lantern = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (active && lantern.current) lantern.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.4) * 0.18;
  });
  return (
    <group>
      <group position={[-2.08, 0.1, -1.35]}>
        <RoundedBox args={[1.25, 1.55, 0.55]} radius={0.08} smoothness={2} position={[0, 0.78, 0]}><Toon color="#3a2145" /></RoundedBox>
        <mesh position={[0, 1.8, 0]}><coneGeometry args={[0.86, 0.75, 4]} /><Toon color="#1d1225" /></mesh>
        {[-0.35, 0.35].map((x) => (
          <RoundedBox key={x} args={[0.25, 0.38, 0.06]} radius={0.04} smoothness={2} position={[x, 1.05, 0.31]}><Toon color={primary} emissive={primary} /></RoundedBox>
        ))}
      </group>
      <group ref={lantern} position={[2.05, 1.52, -0.45]}>
        <mesh position={[0, 0.46, 0]}><cylinderGeometry args={[0.025, 0.025, 0.9, 10]} /><Toon color="#5d6875" /></mesh>
        <RoundedBox args={[0.48, 0.56, 0.34]} radius={0.08} smoothness={3}><meshStandardMaterial color="#ff924d" emissive="#ff6b35" emissiveIntensity={1.2} transparent opacity={0.82} /></RoundedBox>
      </group>
    </group>
  );
}

function TurboCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.85, 0.12, 0.28]} scale={0.92} mode="drive">
        <CharacterCar color="#ff5d35" accent="#ffd23f" numberColor="#ffffff" />
      </Actor>
      <Actor {...common} position={[0.86, 0.12, 0.05]} phase={1.8} scale={0.9} mode="drive">
        <CharacterCar color="#36c9ff" accent="#a78bfa" numberColor="#071018" />
      </Actor>
      <Actor {...common} position={[1.75, 1.3, -0.45]} phase={0.9} scale={0.7} mode="float">
        <PitDrone color="#ffd23f" />
      </Actor>
      <TurboSet active={props.animationsEnabled} />
    </group>
  );
}

function CharacterCar({ color, accent, numberColor }: { color: string; accent: string; numberColor: string }) {
  const wheels = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (wheels.current) wheels.current.rotation.x += delta * 2.4;
  });
  return (
    <group>
      <RoundedBox args={[1.25, 0.45, 0.72]} radius={0.16} smoothness={4} position={[0, 0.38, 0]} castShadow><Toon color={color} /></RoundedBox>
      <RoundedBox args={[0.66, 0.38, 0.58]} radius={0.14} smoothness={4} position={[0.08, 0.72, -0.04]}><Toon color="#bcefff" /></RoundedBox>
      <mesh position={[0.64, 0.41, 0]} rotation={[0, 0, -Math.PI / 2]}><coneGeometry args={[0.32, 0.45, 16]} /><Toon color={color} /></mesh>
      <Eye position={[-0.16, 0.76, 0.29]} /><Eye position={[0.16, 0.76, 0.29]} />
      <mesh position={[-0.64, 0.62, 0]}><boxGeometry args={[0.12, 0.12, 0.96]} /><Toon color={accent} /></mesh>
      <mesh position={[0.42, 0.4, 0.37]}><circleGeometry args={[0.12, 20]} /><Toon color={numberColor} /></mesh>
      <group ref={wheels}>
        {[-0.42, 0.42].flatMap((x) => [-0.38, 0.38].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.18, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.2, 0.2, 0.14, 20]} /><meshStandardMaterial color="#12161d" roughness={0.85} />
          </mesh>
        )))}
      </group>
    </group>
  );
}

function PitDrone({ color }: { color: string }) {
  return (
    <group>
      <mesh scale={[1.2, 0.6, 0.8]}><sphereGeometry args={[0.36, 20, 14]} /><Toon color={color} /></mesh>
      <Eye position={[-0.12, 0.02, 0.3]} /><Eye position={[0.12, 0.02, 0.3]} />
      {[-0.46, 0.46].map((x) => <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.025, 8, 24]} /><Toon color="#f4f7ff" /></mesh>)}
    </group>
  );
}

function TurboSet({ active }: { active: boolean }) {
  const lights = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (active && lights.current) lights.current.position.x = Math.sin(state.clock.elapsedTime * 0.9) * 0.5;
  });
  return (
    <group>
      <mesh position={[0, 0.02, -1.05]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[2.55, 0.2, 10, 72]} /><Toon color="#546372" /></mesh>
      <group ref={lights} position={[-2.15, 1.8, -0.8]}>
        {["#ff4d4d", "#ffd23f", "#46e39e"].map((color, index) => (
          <mesh key={color} position={[index * 0.32, 0, 0]}><sphereGeometry args={[0.12, 16, 12]} /><Toon color={color} emissive={color} /></mesh>
        ))}
      </group>
      <group position={[2.2, 1.25, -0.9]}>
        {Array.from({ length: 12 }, (_, index) => (
          <mesh key={index} position={[(index % 4) * 0.2, Math.floor(index / 4) * 0.2, 0]}><boxGeometry args={[0.2, 0.2, 0.05]} /><Toon color={(index + Math.floor(index / 4)) % 2 ? "#ffffff" : "#15212c"} /></mesh>
        ))}
      </group>
    </group>
  );
}

function GuardianCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.65, 0, 0.28]} scale={0.96} mode="sway">
        <FutureGuardian primary={props.world.colors.primary} accent={props.world.colors.accent} />
      </Actor>
      <Actor {...common} position={[0.78, 0, 0.25]} phase={1.4} scale={0.9}>
        <RobotDog primary="#a78bfa" accent="#38bdf8" />
      </Actor>
      <Actor {...common} position={[1.72, 1.38, -0.3]} phase={0.4} scale={0.65} mode="float">
        <ShieldDrone primary="#38bdf8" />
      </Actor>
      <GuardianSet active={props.animationsEnabled} primary={props.world.colors.primary} />
    </group>
  );
}

function FutureGuardian({ primary, accent }: { primary: string; accent: string }) {
  return (
    <group>
      <RoundedBox args={[0.68, 0.76, 0.42]} radius={0.14} smoothness={4} position={[0, 0.9, 0]} castShadow><Toon color="#24394c" /></RoundedBox>
      <mesh position={[0, 1.51, 0]} scale={[1, 0.9, 0.82]} castShadow><sphereGeometry args={[0.37, 22, 18]} /><Toon color="#b9c9d8" /></mesh>
      <mesh position={[0, 1.52, 0.28]} scale={[1.15, 0.45, 0.2]}><sphereGeometry args={[0.3, 20, 14]} /><Toon color={primary} emissive={primary} /></mesh>
      <mesh position={[0, 0.92, 0.24]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.28, 0.28, 0.06]} /><Toon color={accent} emissive={accent} /></mesh>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.47, 0.97, 0]}>
          <mesh><capsuleGeometry args={[0.1, 0.52, 8, 12]} /><Toon color="#71879a" /></mesh>
          {side < 0 ? <mesh position={[side * 0.14, -0.02, 0.1]} rotation={[0, Math.PI / 2, 0]} scale={[0.7, 1, 0.18]}><dodecahedronGeometry args={[0.38, 0]} /><meshPhysicalMaterial color={primary} transparent opacity={0.58} emissive={primary} emissiveIntensity={0.45} /></mesh> : null}
        </group>
      ))}
      {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.22, 0]}><capsuleGeometry args={[0.12, 0.38, 8, 12]} /><Toon color="#486075" /></mesh>)}
    </group>
  );
}

function RobotDog({ primary, accent }: { primary: string; accent: string }) {
  return (
    <group>
      <RoundedBox args={[0.82, 0.55, 0.46]} radius={0.16} smoothness={4} position={[0, 0.62, 0]}><Toon color={primary} /></RoundedBox>
      <RoundedBox args={[0.48, 0.46, 0.42]} radius={0.12} smoothness={3} position={[-0.52, 0.88, 0.05]}><Toon color="#dfe9f3" /></RoundedBox>
      <Eye position={[-0.68, 0.93, 0.27]} /><Eye position={[-0.48, 0.93, 0.27]} />
      {[-0.22, 0.22].map((z) => [-0.3, 0.3].map((x) => <mesh key={`${x}-${z}`} position={[x, 0.2, z]}><capsuleGeometry args={[0.07, 0.28, 8, 10]} /><Toon color="#5f6f82" /></mesh>))}
      <group position={[0.48, 0.84, 0]} rotation={[0, 0, -0.7]}><mesh><capsuleGeometry args={[0.055, 0.38, 8, 10]} /><Toon color={accent} emissive={accent} /></mesh></group>
      {[-0.66, -0.38].map((x) => <mesh key={x} position={[x, 1.22, 0]} rotation={[0, 0, x < -0.5 ? -0.25 : 0.25]}><coneGeometry args={[0.09, 0.28, 8]} /><Toon color={accent} /></mesh>)}
    </group>
  );
}

function ShieldDrone({ primary }: { primary: string }) {
  return (
    <group>
      <mesh scale={[0.75, 1, 0.3]}><dodecahedronGeometry args={[0.42, 0]} /><Toon color={primary} emissive={primary} /></mesh>
      <mesh position={[0, 0, 0.19]}><circleGeometry args={[0.14, 20]} /><Toon color="#ffffff" emissive="#ffffff" /></mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.56, 0.025, 8, 32]} /><Toon color="#a78bfa" emissive="#a78bfa" /></mesh>
    </group>
  );
}

function GuardianSet({ active, primary }: { active: boolean; primary: string }) {
  const rings = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (active && rings.current) {
      rings.current.rotation.x += delta * 0.18;
      rings.current.rotation.y += delta * 0.26;
    }
  });
  return (
    <group>
      <group ref={rings} position={[0, 1.35, -2.1]}>
        {[1.7, 2.05, 2.35].map((radius, index) => <mesh key={radius} rotation={[index * 0.55, index * 0.35, 0]}><torusGeometry args={[radius, 0.018, 8, 72]} /><Toon color={index % 2 ? "#a78bfa" : primary} emissive={index % 2 ? "#a78bfa" : primary} /></mesh>)}
      </group>
      {[-2.15, 2.15].map((x) => <RoundedBox key={x} args={[0.72, 1.15, 0.08]} radius={0.08} smoothness={3} position={[x, 1.08, -1]} rotation={[0, x < 0 ? 0.3 : -0.3, 0]}><meshPhysicalMaterial color={primary} transparent opacity={0.28} emissive={primary} emissiveIntensity={0.5} /></RoundedBox>)}
    </group>
  );
}

function WildworldCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.9, 0, 0.3]} scale={0.9} mode="sway"><FoxExplorer accent={props.world.colors.accent} /></Actor>
      <Actor {...common} position={[0.32, 0, 0.38]} phase={1.2} scale={0.92}><PandaBuilder primary={props.world.colors.primary} /></Actor>
      <Actor {...common} position={[1.4, 1.15, 0]} phase={2.2} scale={0.74} mode="float"><OwlGuide primary="#fbbf24" /></Actor>
      <WildworldSet active={props.animationsEnabled} primary={props.world.colors.primary} />
    </group>
  );
}

function FoxExplorer({ accent }: { accent: string }) {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} scale={[0.74, 1, 0.7]}><sphereGeometry args={[0.43, 22, 16]} /><Toon color="#e97635" /></mesh>
      <mesh position={[0, 1.34, 0.04]}><sphereGeometry args={[0.4, 22, 16]} /><Toon color="#e97635" /></mesh>
      {[-0.26, 0.26].map((x) => <mesh key={x} position={[x, 1.72, 0]} rotation={[0, 0, x < 0 ? -0.2 : 0.2]}><coneGeometry args={[0.17, 0.48, 9]} /><Toon color="#b94825" /></mesh>)}
      <mesh position={[0, 1.2, 0.42]} scale={[0.74, 0.52, 1]}><sphereGeometry args={[0.26, 18, 14]} /><Toon color="#fff0d2" /></mesh>
      <Eye position={[-0.13, 1.42, 0.37]} /><Eye position={[0.13, 1.42, 0.37]} />
      <mesh position={[0, 1.17, 0.62]}><sphereGeometry args={[0.065, 12, 10]} /><Toon color="#172019" /></mesh>
      <mesh position={[0, 0.98, 0]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.3, 0.09, 10, 28, Math.PI * 1.6]} /><Toon color={accent} /></mesh>
      {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 0.18, 0]}><capsuleGeometry args={[0.1, 0.31, 8, 12]} /><Toon color="#95411f" /></mesh>)}
      <group position={[0.46, 0.7, -0.1]} rotation={[0.3, 0, -0.62]}><mesh><capsuleGeometry args={[0.15, 0.58, 8, 14]} /><Toon color="#e97635" /></mesh><mesh position={[0, 0.35, 0]}><sphereGeometry args={[0.16, 14, 10]} /><Toon color="#fff0d2" /></mesh></group>
    </group>
  );
}

function PandaBuilder({ primary }: { primary: string }) {
  return (
    <group>
      <mesh position={[0, 0.72, 0]} scale={[0.86, 1.05, 0.78]}><sphereGeometry args={[0.46, 22, 16]} /><Toon color="#f4f5ef" /></mesh>
      <mesh position={[0, 1.36, 0.02]}><sphereGeometry args={[0.42, 22, 16]} /><Toon color="#f4f5ef" /></mesh>
      {[-0.27, 0.27].map((x) => <mesh key={x} position={[x, 1.65, 0]}><sphereGeometry args={[0.16, 16, 12]} /><Toon color="#222b2b" /></mesh>)}
      {[-0.15, 0.15].map((x) => <mesh key={x} position={[x, 1.42, 0.34]} scale={[1.2, 0.8, 0.4]}><sphereGeometry args={[0.12, 14, 10]} /><Toon color="#222b2b" /></mesh>)}
      <Eye position={[-0.15, 1.45, 0.41]} /><Eye position={[0.15, 1.45, 0.41]} />
      <RoundedBox args={[0.62, 0.48, 0.08]} radius={0.06} smoothness={3} position={[0, 0.78, 0.4]}><Toon color={primary} /></RoundedBox>
      {[-0.2, 0.2].map((x) => <mesh key={x} position={[x, 0.17, 0]}><capsuleGeometry args={[0.12, 0.3, 8, 12]} /><Toon color="#222b2b" /></mesh>)}
    </group>
  );
}

function OwlGuide({ primary }: { primary: string }) {
  return (
    <group>
      <mesh scale={[0.82, 1, 0.7]}><sphereGeometry args={[0.45, 22, 16]} /><Toon color="#8b5d36" /></mesh>
      {[-0.19, 0.19].map((x) => <mesh key={x} position={[x, 0.1, 0.31]}><sphereGeometry args={[0.18, 16, 12]} /><Toon color="#f4e4bd" /></mesh>)}
      <Eye position={[-0.19, 0.12, 0.46]} /><Eye position={[0.19, 0.12, 0.46]} />
      <mesh position={[0, -0.08, 0.48]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[0.09, 0.25, 5]} /><Toon color={primary} /></mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.38, -0.02, -0.02]} rotation={[0, 0, side * 0.65]} scale={[0.4, 1.15, 0.22]}><sphereGeometry args={[0.35, 18, 12]} /><Toon color="#654128" /></mesh>)}
    </group>
  );
}

function WildworldSet({ active, primary }: { active: boolean; primary: string }) {
  const canopy = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (active && canopy.current) canopy.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.55) * 0.025;
  });
  return (
    <group ref={canopy}>
      {[-2.15, 2.12].map((x, tree) => (
        <group key={x} position={[x, 0, -1.25]}>
          <mesh position={[0, 0.82, 0]}><cylinderGeometry args={[0.18, 0.25, 1.65, 10]} /><Toon color="#7a4f2b" /></mesh>
          {[[-0.35, 1.7], [0.28, 1.85], [0, 2.2]].map(([dx, y], index) => <mesh key={index} position={[dx, y, 0]} scale={[1.1, 0.82, 0.72]}><sphereGeometry args={[0.58 - index * 0.04, 18, 14]} /><Toon color={tree ? primary : index % 2 ? "#46b879" : "#2e9c62"} /></mesh>)}
        </group>
      ))}
      <mesh position={[0, 0.06, -1.2]} scale={[2.8, 0.12, 1.2]}><sphereGeometry args={[1, 32, 14]} /><Toon color="#174f34" /></mesh>
    </group>
  );
}

function PanelverseCrew(props: WorldCastProps) {
  const common = castMotion(props);
  return (
    <group>
      <Actor {...common} position={[-0.72, 0, 0.32]} scale={0.94} mode="sway"><ComicHero primary={props.world.colors.primary} accent={props.world.colors.accent} emblem="star" /></Actor>
      <Actor {...common} position={[0.72, 0.02, 0.28]} phase={1.4} scale={0.92}><ComicHero primary="#6657e8" accent="#55e5d4" emblem="bolt" /></Actor>
      <Actor {...common} position={[1.7, 1.25, -0.25]} phase={2.1} scale={0.62} mode="float"><ComicCamera color="#ffd23f" /></Actor>
      <PanelSet active={props.animationsEnabled} primary={props.world.colors.primary} accent={props.world.colors.accent} />
    </group>
  );
}

function ComicHero({ primary, accent, emblem }: { primary: string; accent: string; emblem: "star" | "bolt" }) {
  return (
    <group>
      <mesh position={[0, 1.46, 0]}><sphereGeometry args={[0.31, 22, 16]} /><Toon color="#9a624c" /></mesh>
      <mesh position={[0, 1.51, 0.25]} scale={[1.25, 0.45, 0.2]}><sphereGeometry args={[0.25, 18, 12]} /><Toon color={accent} /></mesh>
      <Eye position={[-0.1, 1.54, 0.3]} /><Eye position={[0.1, 1.54, 0.3]} />
      <mesh position={[0, 0.92, 0]} scale={[0.82, 1.2, 0.65]}><capsuleGeometry args={[0.31, 0.58, 10, 18]} /><Toon color={primary} /></mesh>
      <mesh position={[0, 0.96, 0.31]} rotation={[0, 0, emblem === "star" ? 0 : Math.PI / 4]}><circleGeometry args={[0.16, emblem === "star" ? 5 : 4]} /><Toon color={accent} emissive={accent} /></mesh>
      {[-1, 1].map((side) => <mesh key={side} position={[side * 0.43, 0.94, 0]} rotation={[0, 0, side * -0.15]}><capsuleGeometry args={[0.085, 0.5, 8, 12]} /><Toon color={primary} /></mesh>)}
      {[-0.18, 0.18].map((x) => <mesh key={x} position={[x, 0.2, 0]}><capsuleGeometry args={[0.11, 0.38, 8, 12]} /><Toon color="#25314b" /></mesh>)}
      <mesh position={[0, 0.92, -0.32]} rotation={[-0.12, 0, 0]}><coneGeometry args={[0.48, 1.35, 8, 1, true]} /><meshToonMaterial color={accent} side={THREE.DoubleSide} /></mesh>
    </group>
  );
}

function ComicCamera({ color }: { color: string }) {
  return (
    <group>
      <RoundedBox args={[0.7, 0.48, 0.4]} radius={0.08} smoothness={3}><Toon color={color} /></RoundedBox>
      <mesh position={[0, 0, 0.26]}><cylinderGeometry args={[0.18, 0.22, 0.24, 18]} /><Toon color="#24314b" /></mesh>
      <mesh position={[-0.22, 0.32, 0]}><sphereGeometry args={[0.14, 14, 10]} /><Toon color="#ff5da2" /></mesh>
      <mesh position={[0.22, 0.32, 0]}><sphereGeometry args={[0.14, 14, 10]} /><Toon color="#55e5d4" /></mesh>
    </group>
  );
}

function PanelSet({ active, primary, accent }: { active: boolean; primary: string; accent: string }) {
  const panels = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (active && panels.current) panels.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.55) * 0.12;
  });
  return (
    <group ref={panels} position={[0, 1.1, -1.7]}>
      {[
        [-2, 0.45, -0.18, primary],
        [0, 1.25, 0.08, accent],
        [2, 0.35, 0.2, "#55e5d4"],
      ].map(([x, y, rotation, color], index) => (
        <group key={index} position={[x as number, y as number, 0]} rotation={[0, rotation as number, index % 2 ? -0.08 : 0.08]}>
          <RoundedBox args={[1.15, 1.05, 0.08]} radius={0.08} smoothness={3}><Toon color={color as string} /></RoundedBox>
          <mesh position={[0, 0, 0.08]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.45, 0.45, 0.05]} /><Toon color="#fff7e8" /></mesh>
        </group>
      ))}
    </group>
  );
}

function castMotion(props: WorldCastProps) {
  return {
    behavior: props.behavior,
    active: props.animationsEnabled,
    motion: props.motionProfile,
  };
}
