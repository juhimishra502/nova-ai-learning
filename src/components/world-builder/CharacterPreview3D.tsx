"use client";

import { forwardRef, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type {
  Accessory,
  BodyShape,
  CompanionType,
  HeroTrait,
  WorldFeature,
  WorldMood,
  WorldSetting,
} from "@/lib/world-builder/model";
import { isDarkFairyRequest, isZooRequest } from "@/lib/world-builder/model";

export interface CharacterPreview3DProps {
  idea: string;
  heroName: string;
  trait: HeroTrait;
  bodyShape: BodyShape;
  color: string;
  accessory: Accessory;
  companionName: string;
  companionType: CompanionType;
  worldSetting: WorldSetting;
  worldMood: WorldMood;
  worldFeature: WorldFeature;
  active?: boolean;
}

export function CharacterPreview3D(props: CharacterPreview3DProps) {
  const darkFairy = isDarkFairyRequest(props.idea);
  const zooWorld = isZooRequest(props.idea);
  return (
    <div
      className="h-[23rem] w-full overflow-hidden rounded-card-lg border border-border/80 shadow-raised sm:h-[31rem]"
      style={{
        background: darkFairy
          ? "radial-gradient(circle at 72% 18%, rgba(90,255,128,.2), transparent 27%), linear-gradient(160deg, #170e25, #030509 72%)"
          : zooWorld
            ? "radial-gradient(circle at 75% 16%, rgba(255,216,88,.24), transparent 29%), linear-gradient(160deg, #173e35, #071b20 74%)"
          : "radial-gradient(circle at 70% 15%, color-mix(in srgb, var(--world-rim) 25%, transparent), transparent 34%), linear-gradient(160deg, var(--world-sky-top), var(--world-sky-bottom))",
      }}
      role="img"
      aria-label={
        darkFairy
          ? `Animated cinematic horned dark fairy with staff and raven for ${props.idea}`
          : zooWorld
            ? `Animated safari ranger and lion cub for ${props.idea}`
          : `Animated 3D preview of ${props.heroName} and ${props.companionName}`
      }
    >
      <Canvas
        camera={{ position: [0, 1.4, 6.7], fov: 38 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
        shadows
      >
        <fog attach="fog" args={[darkFairy ? "#05050a" : "#11162f", 7, 15]} />
        <ambientLight intensity={darkFairy ? 0.42 : 0.8} />
        <hemisphereLight
          args={[darkFairy ? "#a7d6a4" : "#ffffff", "#151338", darkFairy ? 0.78 : 1.4]}
        />
        <directionalLight
          castShadow
          position={[-3, 6, 5]}
          intensity={3.1}
          color={darkFairy ? "#d8e6cf" : "#fff4dd"}
        />
        <pointLight
          position={[4, 2, 2]}
          intensity={darkFairy ? 28 : 22}
          color={darkFairy ? "#69ff79" : props.color}
        />
        <Sparkles
          count={30}
          speed={props.active === false ? 0 : 0.25}
          size={2.2}
          scale={[7, 4, 3]}
          color={darkFairy ? "#8dff9b" : "#ffffff"}
        />

        {darkFairy ? (
          <>
            <DarkFairyModel active={props.active !== false} />
            <RavenCompanion active={props.active !== false} />
          </>
        ) : zooWorld ? (
          <>
            <HeroModel {...props} />
            <LionCubCompanion active={props.active !== false} />
          </>
        ) : (
          <>
            <HeroModel {...props} />
            <CompanionModel
              name={props.companionName}
              type={props.companionType}
              color={props.color}
              active={props.active !== false}
            />
          </>
        )}

        <WorldStage
          setting={props.worldSetting}
          mood={props.worldMood}
          feature={props.worldFeature}
          color={darkFairy ? "#63ff78" : props.color}
          darkFairy={darkFairy}
          active={props.active !== false}
        />
        <ContactShadows position={[0, -1.04, 0]} scale={6} opacity={0.62} blur={2.2} />
      </Canvas>
    </div>
  );
}

/** Authored cinematic preset for Maleficent / horned-dark-fairy requests. */
function DarkFairyModel({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null);
  const orb = useRef<THREE.Mesh>(null);
  const horns = useMemo(() => {
    const makeHorn = (side: -1 | 1) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.27, 1.72, 0),
          new THREE.Vector3(side * 0.48, 2.02, -0.02),
          new THREE.Vector3(side * 0.42, 2.34, -0.03),
          new THREE.Vector3(side * 0.62, 2.58, -0.08),
          new THREE.Vector3(side * 0.5, 2.82, -0.12),
        ]),
        30,
        0.105,
        10,
        false,
      );
    return [makeHorn(-1), makeHorn(1)];
  }, []);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    if (group.current) {
      group.current.position.y = -0.05 + Math.sin(t * 1.15) * 0.035;
      group.current.rotation.y = Math.sin(t * 0.42) * 0.08;
    }
    if (orb.current) {
      const pulse = 1 + Math.sin(t * 3.1) * 0.12;
      orb.current.scale.setScalar(pulse);
    }
  });

  return (
    <group ref={group} position={[-0.38, -0.05, 0]} scale={0.9}>
      {/* Layered black gown and purple inner robe. */}
      <mesh castShadow position={[0, -0.15, -0.04]}>
        <coneGeometry args={[1.02, 2.55, 28]} />
        <meshStandardMaterial color="#090711" roughness={0.34} metalness={0.2} />
      </mesh>
      <mesh castShadow position={[0, 0.18, 0.48]} scale={[0.5, 1, 0.22]}>
        <coneGeometry args={[0.74, 2.05, 20]} />
        <meshStandardMaterial color="#4a1769" roughness={0.42} />
      </mesh>
      <mesh castShadow position={[0, 0.78, 0]} scale={[0.78, 1.08, 0.62]}>
        <capsuleGeometry args={[0.46, 0.7, 10, 24]} />
        <meshStandardMaterial color="#15101f" roughness={0.32} />
      </mesh>

      {/* High winged collar. */}
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          castShadow
          position={[side * 0.47, 1.02, -0.05]}
          rotation={[0, 0, side * -0.45]}
          scale={[0.34, 0.9, 0.12]}
        >
          <coneGeometry args={[0.54, 1.15, 4]} />
          <meshStandardMaterial color="#0a0710" roughness={0.32} />
        </mesh>
      ))}

      {/* Sculpted pale face, sharp brows, and deep red lips. */}
      <mesh castShadow position={[0, 1.48, 0.08]} scale={[0.68, 0.86, 0.62]}>
        <sphereGeometry args={[0.66, 40, 32]} />
        <meshStandardMaterial color="#d6d2bb" roughness={0.5} />
      </mesh>
      <mesh position={[-0.2, 1.56, 0.49]} scale={[1.18, 0.58, 0.7]}>
        <sphereGeometry args={[0.075, 18, 14]} />
        <meshStandardMaterial color="#c6f08a" emissive="#5ea341" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0.2, 1.56, 0.49]} scale={[1.18, 0.58, 0.7]}>
        <sphereGeometry args={[0.075, 18, 14]} />
        <meshStandardMaterial color="#c6f08a" emissive="#5ea341" emissiveIntensity={0.4} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={`brow-${side}`}
          position={[side * 0.2, 1.72, 0.54]}
          rotation={[0, 0, side * -0.22]}
        >
          <boxGeometry args={[0.28, 0.045, 0.045]} />
          <meshStandardMaterial color="#171019" />
        </mesh>
      ))}
      <mesh position={[0, 1.28, 0.55]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.16, 0.035, 8, 28, Math.PI]} />
        <meshStandardMaterial color="#8d183b" roughness={0.35} />
      </mesh>

      {/* Black sculpted headpiece and curved horns. */}
      <mesh castShadow position={[0, 1.76, -0.03]} scale={[0.74, 0.62, 0.65]}>
        <sphereGeometry args={[0.7, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
        <meshStandardMaterial color="#08080d" roughness={0.25} metalness={0.38} />
      </mesh>
      {horns.map((geometry, index) => (
        <mesh key={index} castShadow geometry={geometry}>
          <meshStandardMaterial color="#08080b" roughness={0.22} metalness={0.58} />
        </mesh>
      ))}

      {/* Long sleeves and magic staff. */}
      <Limb position={[-0.65, 0.82, 0]} rotation={[0, 0, -0.5]} color="#0d0914" />
      <Limb position={[0.65, 0.82, 0]} rotation={[0, 0, 0.62]} color="#0d0914" />
      <mesh castShadow position={[1.02, 0.2, 0.2]} rotation={[0, 0, -0.08]}>
        <cylinderGeometry args={[0.045, 0.075, 3.35, 14]} />
        <meshStandardMaterial color="#33220f" roughness={0.72} />
      </mesh>
      <mesh ref={orb} position={[1.14, 1.88, 0.2]}>
        <sphereGeometry args={[0.24, 28, 22]} />
        <meshStandardMaterial
          color="#7bff73"
          emissive="#3cff55"
          emissiveIntensity={3.4}
          roughness={0.18}
        />
      </mesh>
      <pointLight position={[1.14, 1.88, 0.5]} color="#55ff66" intensity={15} distance={4} />
    </group>
  );
}

function RavenCompanion({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null);
  const leftWing = useRef<THREE.Mesh>(null);
  const rightWing = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!active) return;
    const flap = Math.sin(state.clock.elapsedTime * 5.2) * 0.28;
    if (group.current) group.current.position.y = 0.35 + Math.sin(state.clock.elapsedTime * 1.8) * 0.08;
    if (leftWing.current) leftWing.current.rotation.z = 0.45 + flap;
    if (rightWing.current) rightWing.current.rotation.z = -0.45 - flap;
  });

  return (
    <group ref={group} position={[1.45, 0.35, 0.25]} scale={0.72}>
      <mesh castShadow scale={[0.66, 0.95, 0.58]}>
        <sphereGeometry args={[0.56, 26, 20]} />
        <meshStandardMaterial color="#090a10" roughness={0.3} metalness={0.42} />
      </mesh>
      <mesh castShadow position={[0, 0.58, 0.12]}>
        <sphereGeometry args={[0.4, 24, 18]} />
        <meshStandardMaterial color="#0a0a0e" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.55, 0.54]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 0.48, 4]} />
        <meshStandardMaterial color="#32303d" metalness={0.3} />
      </mesh>
      {[-0.14, 0.14].map((x) => (
        <mesh key={x} position={[x, 0.7, 0.38]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#76ff72" emissive="#39d84d" emissiveIntensity={1.4} />
        </mesh>
      ))}
      <mesh ref={leftWing} castShadow position={[-0.52, 0.02, 0]} rotation={[0.1, 0, 0.45]}>
        <coneGeometry args={[0.42, 1.25, 4]} />
        <meshStandardMaterial color="#08080c" roughness={0.38} />
      </mesh>
      <mesh ref={rightWing} castShadow position={[0.52, 0.02, 0]} rotation={[0.1, 0, -0.45]}>
        <coneGeometry args={[0.42, 1.25, 4]} />
        <meshStandardMaterial color="#08080c" roughness={0.38} />
      </mesh>
    </group>
  );
}

function LionCubCompanion({ active }: { active: boolean }) {
  const group = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!active) return;
    const t = state.clock.elapsedTime;
    if (group.current) group.current.position.y = -0.2 + Math.sin(t * 1.9) * 0.045;
    if (tail.current) tail.current.rotation.z = -0.7 + Math.sin(t * 2.8) * 0.22;
  });

  return (
    <group ref={group} position={[1.35, -0.2, 0.2]} scale={0.7}>
      <mesh castShadow position={[0, -0.15, 0]} scale={[1.15, 0.82, 0.82]}>
        <sphereGeometry args={[0.58, 30, 24]} />
        <meshStandardMaterial color="#d99132" roughness={0.58} />
      </mesh>
      <mesh castShadow position={[0, 0.48, 0.08]}>
        <sphereGeometry args={[0.55, 32, 24]} />
        <meshStandardMaterial color="#7f401e" roughness={0.68} />
      </mesh>
      <mesh castShadow position={[0, 0.48, 0.32]}>
        <sphereGeometry args={[0.42, 30, 24]} />
        <meshStandardMaterial color="#e8a84a" roughness={0.54} />
      </mesh>
      {[-0.33, 0.33].map((x) => (
        <mesh key={`ear-${x}`} castShadow position={[x, 0.84, 0.1]}>
          <sphereGeometry args={[0.18, 18, 14]} />
          <meshStandardMaterial color="#a45b28" roughness={0.62} />
        </mesh>
      ))}
      {[-0.15, 0.15].map((x) => (
        <mesh key={`eye-${x}`} position={[x, 0.56, 0.7]}>
          <sphereGeometry args={[0.055, 14, 14]} />
          <meshStandardMaterial color="#17110d" />
        </mesh>
      ))}
      <mesh position={[0, 0.38, 0.72]}>
        <sphereGeometry args={[0.085, 14, 12]} />
        <meshStandardMaterial color="#2b1711" />
      </mesh>
      {[-0.28, 0.28].map((x) => (
        <mesh key={`paw-${x}`} castShadow position={[x, -0.62, 0.28]}>
          <capsuleGeometry args={[0.14, 0.35, 8, 14]} />
          <meshStandardMaterial color="#d99132" roughness={0.58} />
        </mesh>
      ))}
      <group ref={tail} position={[0.5, -0.08, -0.1]} rotation={[0, 0, -0.7]}>
        <mesh position={[0.4, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.08, 0.7, 8, 12]} />
          <meshStandardMaterial color="#d99132" roughness={0.58} />
        </mesh>
        <mesh position={[0.82, 0, 0]}>
          <sphereGeometry args={[0.13, 16, 12]} />
          <meshStandardMaterial color="#7f401e" roughness={0.66} />
        </mesh>
      </group>
    </group>
  );
}

function WorldStage({
  setting,
  mood,
  feature,
  color,
  darkFairy,
  active,
}: {
  setting: WorldSetting;
  mood: WorldMood;
  feature: WorldFeature;
  color: string;
  darkFairy: boolean;
  active: boolean;
}) {
  const ground = darkFairy ? "#07070c" : mood === "stormy" ? "#11172e" : "#171d49";
  return (
    <group>
      <mesh receiveShadow position={[0, -1.18, 0]}>
        <cylinderGeometry args={[2.7, 3, 0.28, 64]} />
        <meshStandardMaterial color={ground} metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[0, -1.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.42, 0.035, 10, 80]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.5} />
      </mesh>
      <WorldSetPieces setting={darkFairy ? "thorn-castle" : setting} color={color} />
      <WorldFeatureProp feature={feature} color={color} active={active} />
    </group>
  );
}

function WorldSetPieces({ setting, color }: { setting: WorldSetting; color: string }) {
  if (setting === "thorn-castle") {
    return (
      <group position={[0, -0.35, -3.2]}>
        {[-2.2, -1.15, 0, 1.15, 2.2].map((x, index) => (
          <group key={x} position={[x, index % 2 ? 0.35 : 0, 0]}>
            <mesh>
              <cylinderGeometry args={[0.32, 0.48, 2.6 + (index % 2) * 0.7, 10]} />
              <meshStandardMaterial color="#0a0810" roughness={0.52} />
            </mesh>
            <mesh position={[0, 1.55 + (index % 2) * 0.35, 0]}>
              <coneGeometry args={[0.52, 1.1, 8]} />
              <meshStandardMaterial color="#120b18" roughness={0.48} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.3, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.55, 0.07, 8, 48, Math.PI]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }
  if (setting === "enchanted-forest") {
    return (
      <group position={[0, -0.15, -2.9]}>
        {[-2.4, -1.35, 1.4, 2.45].map((x, index) => (
          <group key={x} position={[x, index % 2 ? 0.2 : -0.25, 0]}>
            <mesh><cylinderGeometry args={[0.16, 0.28, 2.8, 10]} /><meshStandardMaterial color="#2a1a22" /></mesh>
            <mesh position={[0, 1.4, 0]}><coneGeometry args={[0.9, 1.9, 10]} /><meshStandardMaterial color="#153c35" /></mesh>
          </group>
        ))}
      </group>
    );
  }
  if (setting === "floating-city") {
    return (
      <group position={[0, 0.25, -3.4]}>
        {[-2.2, -1.05, 0, 1.2, 2.35].map((x, index) => (
          <Float key={x} speed={0.5 + index * 0.08} floatIntensity={0.3}>
            <mesh position={[x, (index % 3) * 0.45, 0]}>
              <octahedronGeometry args={[0.62 + (index % 2) * 0.22, 0]} />
              <meshStandardMaterial color={index % 2 ? "#403f75" : color} metalness={0.45} />
            </mesh>
          </Float>
        ))}
      </group>
    );
  }
  return (
    <group position={[0, 0.4, -3.8]}>
      <mesh position={[2, 1.7, 0]}><sphereGeometry args={[0.8, 32, 24]} /><meshStandardMaterial color="#edf2d0" emissive="#dfe6bd" emissiveIntensity={0.6} /></mesh>
      <mesh position={[0, -1.1, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[4.5, 64]} /><meshStandardMaterial color="#111f43" metalness={0.5} roughness={0.2} /></mesh>
    </group>
  );
}

function WorldFeatureProp({ feature, color, active }: { feature: WorldFeature; color: string; active: boolean }) {
  if (feature === "portal") {
    return (
      <Float speed={active ? 0.8 : 0} rotationIntensity={active ? 0.18 : 0}>
        <mesh position={[2, 0.85, -1.6]} rotation={[0, 0.25, 0]}>
          <torusGeometry args={[0.72, 0.11, 12, 64]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.2} />
        </mesh>
      </Float>
    );
  }
  if (feature === "dragon") {
    return (
      <Float speed={active ? 1.1 : 0} floatIntensity={active ? 0.45 : 0}>
        <mesh position={[1.9, 1.45, -1.5]} rotation={[0.3, 0.4, 0.1]}>
          <torusKnotGeometry args={[0.34, 0.1, 80, 10, 2, 3]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} />
        </mesh>
      </Float>
    );
  }
  if (feature === "waterfall") {
    return (
      <mesh position={[2.15, 0.7, -2]}>
        <boxGeometry args={[0.72, 2.5, 0.12]} />
        <meshStandardMaterial color="#60d9ff" transparent opacity={0.5} emissive="#2a91bd" emissiveIntensity={0.7} />
      </mesh>
    );
  }
  return (
    <Float speed={active ? 1.45 : 0} floatIntensity={active ? 0.35 : 0}>
      <mesh position={[2.05, 0.7, -1.2]} rotation={[0.2, 0, 0.1]}>
        <dodecahedronGeometry args={[0.48, 0]} />
        <meshStandardMaterial color="#78ff72" emissive="#35ff4e" emissiveIntensity={2.4} />
      </mesh>
    </Float>
  );
}

function HeroModel({
  idea,
  trait,
  bodyShape,
  color,
  accessory,
  active = true,
}: CharacterPreview3DProps) {
  const group = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const proportions =
    bodyShape === "tall"
      ? { scale: [0.9, 1.2, 0.9] as const, y: 0.15 }
      : bodyShape === "tiny"
        ? { scale: [0.72, 0.72, 0.72] as const, y: -0.28 }
        : { scale: [1, 1, 1] as const, y: 0 };

  useFrame((state) => {
    if (!group.current || !active) return;
    const t = state.clock.elapsedTime;
    group.current.position.y = proportions.y + Math.sin(t * 1.7) * 0.055;
    group.current.rotation.y = Math.sin(t * 0.55) * 0.12;
    if (leftArm.current) leftArm.current.rotation.z = -0.34 + Math.sin(t * 2.1) * 0.16;
  });

  const smile = trait === "kind" || trait === "curious";
  const zooWorld = isZooRequest(idea);

  return (
    <group ref={group} position={[-0.55, proportions.y, 0]} scale={proportions.scale}>
      <mesh castShadow position={[0, 0.1, 0]} scale={[1, bodyShape === "round" ? 0.9 : 1.08, 0.82]}>
        <capsuleGeometry args={[0.64, 0.88, 10, 24]} />
        <meshStandardMaterial color={color} roughness={0.38} metalness={0.08} />
      </mesh>
      <mesh castShadow position={[0, 1.18, 0.03]}>
        <sphereGeometry args={[0.72, 36, 28]} />
        <meshStandardMaterial color="#ffd6b8" roughness={0.56} />
      </mesh>
      <mesh position={[-0.24, 1.29, 0.65]}>
        <sphereGeometry args={[0.09, 18, 18]} />
        <meshStandardMaterial color="#17152b" />
      </mesh>
      <mesh position={[0.24, 1.29, 0.65]}>
        <sphereGeometry args={[0.09, 18, 18]} />
        <meshStandardMaterial color="#17152b" />
      </mesh>
      <mesh
        position={[0, 1.03, 0.69]}
        rotation={[0, 0, smile ? 0 : Math.PI]}
        scale={[1, smile ? 1 : 0.55, 1]}
      >
        <torusGeometry args={[0.16, 0.025, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#8d3858" />
      </mesh>
      <Limb ref={leftArm} position={[-0.72, 0.3, 0]} rotation={[0, 0, -0.34]} color={color} />
      <Limb position={[0.72, 0.3, 0]} rotation={[0, 0, 0.34]} color={color} />
      <Limb position={[-0.3, -0.78, 0]} rotation={[0, 0, 0.04]} color="#383e77" />
      <Limb position={[0.3, -0.78, 0]} rotation={[0, 0, -0.04]} color="#383e77" />
      <AccessoryModel type={accessory} color={color} />
      {zooWorld ? <SafariHat /> : null}
    </group>
  );
}

function SafariHat() {
  return (
    <group position={[0, 1.83, 0.02]}>
      <mesh castShadow>
        <cylinderGeometry args={[0.42, 0.5, 0.3, 28]} />
        <meshStandardMaterial color="#d2a65f" roughness={0.72} />
      </mesh>
      <mesh castShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[0.75, 0.75, 0.08, 32]} />
        <meshStandardMaterial color="#e2bd76" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.02, 0]}>
        <cylinderGeometry args={[0.51, 0.51, 0.11, 28]} />
        <meshStandardMaterial color="#385847" roughness={0.58} />
      </mesh>
    </group>
  );
}

const Limb = forwardRef<
  THREE.Group,
  {
    position: [number, number, number];
    rotation: [number, number, number];
    color: string;
  }
>(function Limb({ position, rotation, color }, ref) {
  return (
    <group ref={ref} position={position} rotation={rotation}>
      <mesh castShadow position={[0, -0.34, 0]}>
        <capsuleGeometry args={[0.14, 0.48, 8, 14]} />
        <meshStandardMaterial color={color} roughness={0.48} />
      </mesh>
    </group>
  );
});

function AccessoryModel({ type, color }: { type: Accessory; color: string }) {
  if (type === "crown") {
    return (
      <mesh castShadow position={[0, 1.86, 0]} rotation={[0, 0, Math.PI]}>
        <coneGeometry args={[0.42, 0.52, 6]} />
        <meshStandardMaterial color="#ffd75e" metalness={0.55} roughness={0.25} />
      </mesh>
    );
  }
  if (type === "goggles") {
    return (
      <group position={[0, 1.3, 0.69]}>
        {[-0.24, 0.24].map((x) => (
          <mesh key={x} position={[x, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.14, 0.035, 8, 24]} />
            <meshStandardMaterial color="#70edff" metalness={0.5} />
          </mesh>
        ))}
      </group>
    );
  }
  if (type === "backpack") {
    return (
      <mesh castShadow position={[0, 0.25, -0.66]}>
        <boxGeometry args={[0.76, 0.95, 0.32]} />
        <meshStandardMaterial color="#ffbd45" roughness={0.5} />
      </mesh>
    );
  }
  return (
    <mesh castShadow position={[0, 0.22, -0.58]} rotation={[-0.12, 0, 0]}>
      <coneGeometry args={[0.78, 1.65, 4]} />
      <meshStandardMaterial color={color} side={THREE.DoubleSide} roughness={0.48} />
    </mesh>
  );
}

function CompanionModel({
  type,
  color,
  active,
}: {
  name: string;
  type: CompanionType;
  color: string;
  active: boolean;
}) {
  const emojiGeometry = type === "robot" ? "box" : type === "sprite" ? "octa" : "sphere";
  return (
    <Float speed={active ? 1.25 : 0} floatIntensity={active ? 0.42 : 0} rotationIntensity={active ? 0.18 : 0}>
      <group position={[1.35, -0.12, 0.15]} scale={type === "animal" ? 0.86 : 0.72}>
        <mesh castShadow>
          {emojiGeometry === "box" ? (
            <boxGeometry args={[1.05, 1.05, 0.9]} />
          ) : emojiGeometry === "octa" ? (
            <octahedronGeometry args={[0.72, 0]} />
          ) : (
            <sphereGeometry args={[0.68, 28, 22]} />
          )}
          <meshStandardMaterial color={type === "inventor" ? "#ffd35d" : color} roughness={0.4} metalness={type === "robot" ? 0.6 : 0.05} />
        </mesh>
        <mesh position={[-0.22, 0.12, 0.6]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#101329" />
        </mesh>
        <mesh position={[0.22, 0.12, 0.6]}>
          <sphereGeometry args={[0.08, 16, 16]} />
          <meshStandardMaterial color="#101329" />
        </mesh>
        {type === "animal" ? (
          <>
            <mesh position={[-0.42, 0.52, 0]} rotation={[0, 0, -0.3]}>
              <coneGeometry args={[0.22, 0.48, 4]} />
              <meshStandardMaterial color={color} />
            </mesh>
            <mesh position={[0.42, 0.52, 0]} rotation={[0, 0, 0.3]}>
              <coneGeometry args={[0.22, 0.48, 4]} />
              <meshStandardMaterial color={color} />
            </mesh>
          </>
        ) : null}
      </group>
    </Float>
  );
}
