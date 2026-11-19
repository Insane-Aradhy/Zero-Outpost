import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html, Line, OrbitControls, Stars, useCursor } from "@react-three/drei";
import * as THREE from "three";
import { toast } from "sonner";
import { canPlace, clamp } from "@/sim/engine";
import { specOf } from "@/sim/catalog";
import type { ModuleKind, OutpostModule } from "@/sim/types";
import { useMissionStore } from "@/state/mission";
import { useUIStore } from "@/state/ui";
import { ModuleShape, labelHeightOf } from "./module-shapes";

const ACCENT = "#6fd9e4";

function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function terrainHeight(x: number, z: number) {
  const distance = Math.hypot(x, z);
  const flatten = clamp(distance / 34, 0, 1);
  const ridge = smoothNoise(x * 0.028, z * 0.028) * 3.4;
  const detail = smoothNoise(x * 0.11, z * 0.11) * 0.55;
  const far = smoothNoise(x * 0.008, z * 0.008) * 6 * clamp((distance - 60) / 80, 0, 1);
  return (ridge + detail) * (0.05 + 0.95 * flatten) + far - 0.4;
}

function Terrain({ planet }: { planet: "lunar" | "mars" }) {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(280, 280, 110, 110);
    geo.rotateX(-Math.PI / 2);
    const position = geo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const base = new THREE.Color(planet === "lunar" ? "#5a5e63" : "#8a5238");
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const z = position.getZ(i);
      const y = terrainHeight(x, z);
      position.setY(i, y);
      const variation =
        smoothNoise(x * 0.05 + 20, z * 0.05 - 12) * 0.16 +
        smoothNoise(x * 0.3, z * 0.3) * 0.06;
      const color = base.clone().offsetHSL(0, 0, variation - 0.08);
      colors.push(color.r, color.g, color.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, [planet]);

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} metalness={0.04} />
    </mesh>
  );
}

function Craters({ planet }: { planet: "lunar" | "mars" }) {
  const craters = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const angle = i * 2.1 + 0.4;
        const radius = 42 + hash2(i, 3) * 62;
        return {
          x: Math.cos(angle) * radius,
          z: Math.sin(angle) * radius,
          r: 4 + hash2(i, 9) * 9,
        };
      }),
    [],
  );
  return (
    <group>
      {craters.map((crater, i) => (
        <group key={i} position={[crater.x, terrainHeight(crater.x, crater.z) + 0.06, crater.z]}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[crater.r * 0.78, crater.r, 28]} />
            <meshStandardMaterial
              color={planet === "lunar" ? "#6c7075" : "#9a6147"}
              roughness={1}
              transparent
              opacity={0.55}
            />
          </mesh>
          <mesh rotation-x={-Math.PI / 2} position-y={-0.01}>
            <circleGeometry args={[crater.r * 0.77, 28]} />
            <meshStandardMaterial color={planet === "lunar" ? "#3c4045" : "#623824"} roughness={1} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Rocks({ planet }: { planet: "lunar" | "mars" }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const rocks = useMemo(
    () =>
      Array.from({ length: 74 }, (_, i) => {
        const angle = hash2(i, 1) * Math.PI * 2;
        const radius = 28 + hash2(i, 2) * 92;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return {
          x,
          z,
          y: terrainHeight(x, z),
          scale: 0.35 + hash2(i, 4) * 1.7,
          rotation: hash2(i, 5) * Math.PI,
        };
      }),
    [],
  );

  useEffect(() => {
    if (!ref.current) return;
    const dummy = new THREE.Object3D();
    rocks.forEach((rock, index) => {
      dummy.position.set(rock.x, rock.y + rock.scale * 0.25, rock.z);
      dummy.rotation.set(rock.rotation * 0.3, rock.rotation, rock.rotation * 0.2);
      dummy.scale.setScalar(rock.scale);
      dummy.updateMatrix();
      ref.current?.setMatrixAt(index, dummy.matrix);
    });
    ref.current.instanceMatrix.needsUpdate = true;
  }, [rocks]);

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, rocks.length]}>
      <dodecahedronGeometry args={[0.8, 0]} />
      <meshStandardMaterial
        color={planet === "lunar" ? "#7a7d80" : "#8f6248"}
        roughness={1}
        metalness={0.05}
      />
    </instancedMesh>
  );
}

function Lighting({ planet }: { planet: "lunar" | "mars" }) {
  const hour = useMissionStore((s) => s.mission?.hour ?? 9);
  const sun = useMissionStore((s) => s.mission?.env.sun ?? 0.7);
  const angle = Math.PI * clamp((hour - 6) / 12, 0, 1);
  const position: [number, number, number] = [
    Math.cos(angle) * 95,
    Math.max(6, sun * 105),
    Math.sin(angle) * 30 + 24,
  ];
  return (
    <>
      <hemisphereLight
        args={[planet === "lunar" ? "#22303c" : "#3a2a24", "#0a0c10", 0.55]}
      />
      <directionalLight
        position={position}
        intensity={0.4 + sun * 2.3}
        color={planet === "lunar" ? "#fff6e8" : "#ffd9b5"}
      />
      <ambientLight intensity={0.2} color="#a9c9d6" />
    </>
  );
}

function DustField({ intensity, reduced }: { intensity: number; reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const array = new Float32Array(420 * 3);
    for (let i = 0; i < 420; i += 1) {
      const angle = hash2(i, 21) * Math.PI * 2;
      const radius = 8 + hash2(i, 22) * 70;
      array[i * 3] = Math.cos(angle) * radius;
      array[i * 3 + 1] = 0.3 + hash2(i, 23) * 14;
      array[i * 3 + 2] = Math.sin(angle) * radius;
    }
    return array;
  }, []);

  useFrame((_, delta) => {
    if (!ref.current || reduced) return;
    ref.current.rotation.y += delta * 0.03 * (0.4 + intensity);
  });

  return (
    <points ref={ref} visible={intensity > 0.12}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.14}
        color={intensity > 0.4 ? "#d9b184" : "#b9c6d1"}
        transparent
        opacity={0.15 + intensity * 0.35}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}

function Connections({ modules }: { modules: OutpostModule[] }) {
  const lines = useMemo(() => {
    const pairs: { points: [number, number, number][]; powered: boolean }[] = [];
    for (let i = 0; i < modules.length; i += 1) {
      for (let j = i + 1; j < modules.length; j += 1) {
        const a = modules[i];
        const b = modules[j];
        if (a.buildProgress < 1 || b.buildProgress < 1) continue;
        if (Math.hypot(a.x - b.x, a.z - b.z) <= 20) {
          pairs.push({
            points: [
              [a.x, 0.22, a.z],
              [b.x, 0.22, b.z],
            ],
            powered: a.enabled && b.enabled,
          });
        }
      }
    }
    return pairs;
  }, [modules]);

  return (
    <group>
      {lines.map((line, index) => (
        <Line
          key={index}
          points={line.points}
          color={line.powered ? "#4b7f88" : "#5b4242"}
          lineWidth={1.1}
          transparent
          opacity={0.55}
        />
      ))}
    </group>
  );
}

function SelectionRing({ radius, accent }: { radius: number; accent: string }) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ring.current) return;
    const material = ring.current.material as THREE.MeshBasicMaterial;
    material.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 2.2) * 0.25;
  });
  return (
    <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.2}>
      <ringGeometry args={[radius * 0.78, radius * 0.86, 48]} />
      <meshBasicMaterial color={accent} transparent opacity={0.7} side={THREE.DoubleSide} />
    </mesh>
  );
}

function ModuleView({ module, selected }: { module: OutpostModule; selected: boolean }) {
  const [hovered, setHovered] = useState(false);
  const spec = specOf(module.kind);
  const selectModule = useUIStore((s) => s.selectModule);
  const focusModule = useUIStore((s) => s.focusModule);
  const radius = spec.footprint[0] * 0.75;
  useCursor(hovered);

  const status =
    module.buildProgress < 1
      ? "Under construction"
      : !module.enabled
        ? "Offline"
        : module.health < 45
          ? "Degraded"
          : "Nominal";
  const beacon =
    module.buildProgress >= 1 && (!module.enabled || module.health < 45)
      ? module.health < 20
        ? "#f0726f"
        : "#e7b45b"
      : null;

  return (
    <group
      position={[module.x, 0, module.z]}
      rotation-y={module.rotation}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      onClick={(event) => {
        event.stopPropagation();
        selectModule(module.uid);
      }}
      onDoubleClick={(event) => {
        event.stopPropagation();
        focusModule(module.uid);
      }}
    >
      {module.buildProgress >= 1 ? (
        <ModuleShape
          kind={module.kind}
          dust={module.dust}
          powered={module.powered}
          health={module.health}
        />
      ) : (
        <group>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[spec.footprint[0] + 0.5, 0.12, spec.footprint[1] + 0.5]} />
            <meshStandardMaterial color="#222a33" />
          </mesh>
          <mesh position={[0, 1.2, 0]}>
            <boxGeometry args={[spec.footprint[0] * 0.7, 2.1, spec.footprint[1] * 0.7]} />
            <meshBasicMaterial color={ACCENT} wireframe transparent opacity={0.35} />
          </mesh>
          {[-1, 1].map((sx) =>
            [-1, 1].map((sz) => (
              <mesh
                key={`${sx}-${sz}`}
                position={[
                  (sx * spec.footprint[0]) / 2.4,
                  1.2,
                  (sz * spec.footprint[1]) / 2.4,
                ]}
              >
                <boxGeometry args={[0.08, 2.4, 0.08]} />
                <meshBasicMaterial color={ACCENT} transparent opacity={0.35} />
              </mesh>
            )),
          )}
        </group>
      )}

      {selected && <SelectionRing radius={radius} accent={ACCENT} />}
      {hovered && !selected && <SelectionRing radius={radius} accent="#8ba6b0" />}

      {beacon && (
        <mesh position={[radius * 0.7, labelHeightOf(module.kind) - 1.1, 0]}>
          <sphereGeometry args={[0.12, 8, 8]} />
          <meshStandardMaterial color={beacon} emissive={beacon} emissiveIntensity={2.4} />
        </mesh>
      )}

      {(hovered || selected) && (
        <Html
          position={[0, labelHeightOf(module.kind) + 0.4, 0]}
          center
          distanceFactor={26}
          zIndexRange={[30, 10]}
          style={{ pointerEvents: "none" }}
        >
          <div className="w-max rounded-lg border border-white/10 bg-[#0b1118]/92 px-2.5 py-1.5 shadow-xl backdrop-blur">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#e8eef4]">
              {spec.name}
            </p>
            <p className="data mt-0.5 text-[9px] text-[#8fa3b4]">
              {status} · {Math.round(module.health)}%
              {module.buildProgress < 1
                ? ` · ${Math.round(module.buildProgress * 100)}% built`
                : ` · ${module.powered > 0.9 ? "powered" : module.powered > 0.1 ? "curtailed" : "no power"}`}
            </p>
          </div>
        </Html>
      )}

      {module.buildProgress < 1 && (
        <Html position={[0, labelHeightOf(module.kind) + 1.2, 0]} center distanceFactor={26} style={{ pointerEvents: "none" }}>
          <div className="data rounded-full border border-[#6fd9e4]/30 bg-[#0b1118]/90 px-2 py-0.5 text-[9px] text-[#6fd9e4]">
            BUILD {Math.round(module.buildProgress * 100)}%
          </div>
        </Html>
      )}
    </group>
  );
}

function Ghost({
  kind,
  x,
  z,
  rotation,
  valid,
  reason,
}: {
  kind: ModuleKind;
  x: number;
  z: number;
  rotation: number;
  valid: boolean;
  reason: string;
}) {
  const spec = specOf(kind);
  const color = valid ? "#74c9a4" : "#f0726f";
  return (
    <group position={[x, 0.05, z]} rotation-y={rotation}>
      <mesh rotation-x={-Math.PI / 2} position-y={0.02}>
        <planeGeometry args={[spec.footprint[0] + 1, spec.footprint[1] + 1]} />
        <meshBasicMaterial color={color} transparent opacity={0.16} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}-${sz}`}
            position={[(sx * spec.footprint[0]) / 2, 0.6, (sz * spec.footprint[1]) / 2]}
          >
            <boxGeometry args={[0.1, 1.2, 0.1]} />
            <meshBasicMaterial color={color} />
          </mesh>
        )),
      )}
      <mesh position={[0, 0.7, 0]}>
        <boxGeometry args={[spec.footprint[0], 1.2, spec.footprint[1]]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.5} />
      </mesh>
      <Html position={[0, 2, 0]} center distanceFactor={28} style={{ pointerEvents: "none" }}>
        <div
          className="data whitespace-nowrap rounded-full border px-2.5 py-1 text-[9px] backdrop-blur"
          style={{
            borderColor: `${color}55`,
            color,
            background: "rgba(8, 12, 18, 0.9)",
          }}
        >
          {valid ? `${spec.name.toUpperCase()} · CLICK TO BUILD` : reason.toUpperCase()}
        </div>
      </Html>
    </group>
  );
}

function CameraRig() {
  const { camera, controls, size } = useThree();
  const mode = useUIStore((s) => s.cameraMode);
  const nonce = useUIStore((s) => s.cameraNonce);
  const focusUid = useUIStore((s) => s.focusUid);
  const desired = useRef(new THREE.Vector3(40, 30, 46));
  const desiredTarget = useRef(new THREE.Vector3(0, 1, 0));
  const animating = useRef(true);

  useEffect(() => {
    const mission = useMissionStore.getState().mission;
    const compact = size.width < 900;
    let position: [number, number, number] = compact ? [46, 42, 56] : [38, 27, 44];
    let target: [number, number, number] = [0, 1, 0];
    if (mode === "top") position = [0.01, 98, 0.01];
    if (mode === "surface") {
      position = [0, 5, 34];
      target = [0, 2.4, 0];
    }
    if (focusUid && mission) {
      const module = mission.modules.find((m) => m.uid === focusUid);
      if (module) {
        target = [module.x, 1.4, module.z];
        position = [module.x + 15, 11, module.z + 17];
      }
    }
    desired.current.set(...position);
    desiredTarget.current.set(...target);
    animating.current = true;
  }, [mode, nonce, focusUid, size.width]);

  useFrame((_, delta) => {
    if (!animating.current) return;
    const k = 1 - Math.pow(0.001, Math.min(delta, 0.1));
    camera.position.lerp(desired.current, k);
    const orbit = controls as unknown as {
      target: THREE.Vector3;
      update: () => void;
    } | null;
    if (orbit) {
      orbit.target.lerp(desiredTarget.current, k);
      orbit.update();
    }
    if (camera.position.distanceTo(desired.current) < 0.25) animating.current = false;
  });

  return null;
}

function SceneContents() {
  const mission = useMissionStore((s) => s.mission);
  const selectedUid = useUIStore((s) => s.selectedUid);
  const selectModule = useUIStore((s) => s.selectModule);
  const placement = useUIStore((s) => s.placement);
  const cancelPlacement = useUIStore((s) => s.cancelPlacement);
  const reducedMotion = useUIStore((s) => s.reducedMotion);
  const construct = useMissionStore((s) => s.construct);
  const [ghost, setGhost] = useState<{
    x: number;
    z: number;
    valid: boolean;
    reason: string;
  } | null>(null);

  useEffect(() => {
    setGhost(null);
  }, [placement?.kind]);

  if (!mission) return null;

  const handleGroundMove = (event: ThreeEvent<PointerEvent>) => {
    if (!placement) return;
    const x = Math.round(event.point.x);
    const z = Math.round(event.point.z);
    const result = canPlace(mission, placement.kind, x, z);
    setGhost((previous) =>
      previous && previous.x === x && previous.z === z && previous.valid === result.valid
        ? previous
        : { x, z, valid: result.valid, reason: result.reason },
    );
  };

  const handleGroundClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (!placement || !ghost) {
      selectModule(null);
      return;
    }
    const result = construct(placement.kind, ghost.x, ghost.z, placement.rotation);
    if (result.ok) {
      toast.success(`${specOf(placement.kind).name} queued for construction`, {
        description: "Crews will assemble it over the next few hours.",
      });
      cancelPlacement();
    } else {
      toast.error("Cannot build here", { description: result.reason });
    }
  };

  return (
    <>
      <color attach="background" args={["#05080d"]} />
      <fog attach="fog" args={["#060a10", 90, 250]} />
      <Lighting planet={mission.planet} />
      <Stars radius={240} depth={90} count={reducedMotion ? 700 : 1500} factor={4.5} saturation={0} fade speed={reducedMotion ? 0 : 0.4} />
      <mesh position={[-92, 48, -128]}>
        <sphereGeometry args={[7, 24, 24]} />
        <meshBasicMaterial color={mission.planet === "lunar" ? "#6f9fbe" : "#c9d8e4"} />
      </mesh>
      <Terrain planet={mission.planet} />
      <Craters planet={mission.planet} />
      <Rocks planet={mission.planet} />
      <mesh
        rotation-x={-Math.PI / 2}
        position-y={0.16}
        onPointerMove={handleGroundMove}
        onClick={handleGroundClick}
        onPointerLeave={() => setGhost(null)}
      >
        <planeGeometry args={[220, 220]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <Connections modules={mission.modules} />
      <group>
        {mission.modules.map((module) => (
          <ModuleView key={module.uid} module={module} selected={module.uid === selectedUid} />
        ))}
      </group>
      {placement && ghost && (
        <Ghost
          kind={placement.kind}
          x={ghost.x}
          z={ghost.z}
          rotation={placement.rotation}
          valid={ghost.valid}
          reason={ghost.reason}
        />
      )}
      <DustField
        intensity={Math.max(mission.env.stormIntensity, mission.env.dust * 0.4)}
        reduced={reducedMotion}
      />
      <CameraRig />
      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={7}
        maxDistance={150}
        maxPolarAngle={Math.PI / 2 - 0.04}
        target={[0, 1, 0]}
      />
    </>
  );
}

export function OutpostScene() {
  const graphics = useUIStore((s) => s.graphics);
  const selectModule = useUIStore((s) => s.selectModule);
  const dpr: [number, number] =
    graphics === "low" ? [0.8, 1] : graphics === "medium" ? [1, 1.4] : [1, 1.8];

  return (
    <Canvas
      dpr={dpr}
      camera={{ position: [38, 27, 44], fov: 42, near: 0.5, far: 600 }}
      gl={{ antialias: graphics !== "low", powerPreference: "high-performance" }}
      onPointerMissed={() => selectModule(null)}
      className="touch-none"
    >
      <Suspense fallback={null}>
        <SceneContents />
      </Suspense>
    </Canvas>
  );
}
