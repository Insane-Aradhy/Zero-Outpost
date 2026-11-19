import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import { useReducedMotion } from "framer-motion";
import * as THREE from "three";

const ACCENT = "#6fd9e4";

function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x: number, z: number) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  return (
    hash2(xi, zi) * (1 - u) * (1 - v) +
    hash2(xi + 1, zi) * u * (1 - v) +
    hash2(xi, zi + 1) * (1 - u) * v +
    hash2(xi + 1, zi + 1) * u * v
  );
}

function height(x: number, z: number) {
  const distance = Math.hypot(x, z + 4);
  const flatten = Math.min(1, Math.max(0, (distance - 6) / 30));
  return (noise(x * 0.04, z * 0.04) * 2.6 + noise(x * 0.14, z * 0.14) * 0.5) * (0.1 + 0.9 * flatten) - 0.2;
}

function Terrain() {
  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(200, 160, 96, 80);
    geo.rotateX(-Math.PI / 2);
    const position = geo.attributes.position as THREE.BufferAttribute;
    const colors: number[] = [];
    const base = new THREE.Color("#3f4246");
    for (let i = 0; i < position.count; i += 1) {
      const x = position.getX(i);
      const z = position.getZ(i);
      position.setY(i, height(x, z));
      const shade = noise(x * 0.08 + 9, z * 0.08 - 3) * 0.13;
      const color = base.clone().offsetHSL(0, 0, shade - 0.03);
      colors.push(color.r, color.g, color.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    return geo;
  }, []);

  return (
    <mesh geometry={geometry} position={[0, -0.2, -6]}>
      <meshStandardMaterial vertexColors roughness={1} metalness={0.03} />
    </mesh>
  );
}

function Habitat({ position, rotation = 0 }: { position: [number, number, number]; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position={[0, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.15, 1.15, 4.4, 18]} />
        <meshStandardMaterial color="#aab2b9" roughness={0.65} metalness={0.25} />
      </mesh>
      <mesh position={[2.2, 1.1, 0]}>
        <sphereGeometry args={[1.17, 18, 10, 0, Math.PI, 0, Math.PI]} />
        <meshStandardMaterial color="#98a1a9" roughness={0.6} metalness={0.3} />
      </mesh>
      {[-1.3, -0.2, 0.9].map((x) => (
        <mesh key={x} position={[x, 1.35, 1.03]}>
          <boxGeometry args={[0.42, 0.22, 0.04]} />
          <meshStandardMaterial color="#ffe2ab" emissive="#ffcf8a" emissiveIntensity={2.2} />
        </mesh>
      ))}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[4.6, 0.4, 1.6]} />
        <meshStandardMaterial color="#2a2f35" />
      </mesh>
    </group>
  );
}

function Dome({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[2.4, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#8fc7bd"
          transparent
          opacity={0.28}
          roughness={0.15}
          metalness={0.15}
        />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} rotation-y={(i / 6) * Math.PI * 2} position={[0, 1.2, 0]}>
          <torusGeometry args={[2.4, 0.035, 6, 24, Math.PI]} />
          <meshStandardMaterial color="#6b7c7a" />
        </mesh>
      ))}
      <pointLight position={[0, 1.1, 0]} color="#8ef0c4" intensity={2.2} distance={12} />
    </group>
  );
}

function SolarRow({
  position,
  rotation = 0,
  phase = 0,
}: {
  position: [number, number, number];
  rotation?: number;
  phase?: number;
}) {
  const group = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  useFrame((state) => {
    if (!group.current || reduced) return;
    group.current.rotation.z = -0.3 + Math.sin(state.clock.elapsedTime * 0.25 + phase) * 0.12;
  });
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.1, 0.14, 1.8, 8]} />
        <meshStandardMaterial color="#717a83" metalness={0.35} roughness={0.5} />
      </mesh>
      <group ref={group} position={[0, 2.1, 0]} rotation={[-0.4, 0, -0.3]}>
        <mesh>
          <boxGeometry args={[4.6, 0.08, 2.1]} />
          <meshStandardMaterial color="#1d3a4b" metalness={0.55} roughness={0.3} emissive="#0b2a36" emissiveIntensity={0.5} />
        </mesh>
        {[-1.5, 0, 1.5].map((x) => (
          <mesh key={x} position={[x, 0.09, 0]}>
            <boxGeometry args={[1.4, 0.04, 1.85]} />
            <meshStandardMaterial color="#254c60" metalness={0.5} roughness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Antenna({ position }: { position: [number, number, number] }) {
  const dish = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  useFrame((_, delta) => {
    if (!dish.current || reduced) return;
    dish.current.rotation.y += delta * 0.18;
  });
  return (
    <group position={position}>
      <mesh position={[0, 1.7, 0]}>
        <cylinderGeometry args={[0.07, 0.12, 3.4, 8]} />
        <meshStandardMaterial color="#8b949c" metalness={0.4} />
      </mesh>
      <group ref={dish} position={[0, 3.4, 0]} rotation={[0.45, 0, 0]}>
        <mesh>
          <sphereGeometry args={[1.3, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.8]} />
          <meshStandardMaterial color="#c3cbd2" side={THREE.DoubleSide} metalness={0.4} roughness={0.4} />
        </mesh>
      </group>
      <mesh position={[0, 3.75, 0]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#f0726f" emissive="#f0726f" emissiveIntensity={3} />
      </mesh>
    </group>
  );
}

function Rover({ position }: { position: [number, number, number] }) {
  const rover = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  useFrame((state) => {
    if (!rover.current || reduced) return;
    const time = state.clock.elapsedTime * 0.12;
    rover.current.position.x = position[0] + Math.sin(time) * 7;
    rover.current.position.z = position[2] + Math.cos(time * 0.8) * 3;
    rover.current.rotation.y = time + Math.PI / 2;
  });
  return (
    <group ref={rover} position={position}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1.7, 0.55, 1]} />
        <meshStandardMaterial color="#c3c9cd" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh position={[0.35, 0.85, 0]}>
        <boxGeometry args={[0.7, 0.35, 0.7]} />
        <meshStandardMaterial color="#8a939a" metalness={0.4} />
      </mesh>
      {[-0.6, 0.6].map((x) =>
        [-0.5, 0.5].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.25, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.14, 10]} />
            <meshStandardMaterial color="#34393e" />
          </mesh>
        )),
      )}
      <pointLight position={[1.1, 0.7, 0]} color="#dff2ff" intensity={1.4} distance={6} />
      <mesh position={[1.2, 0.7, 0]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#e8f7ff" emissive="#e8f7ff" emissiveIntensity={3} />
      </mesh>
    </group>
  );
}

function Satellite() {
  const satellite = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  useFrame((state, delta) => {
    if (!satellite.current || reduced) return;
    satellite.current.rotation.y += delta * 0.08;
    satellite.current.position.y = 15 + Math.sin(state.clock.elapsedTime * 0.2) * 0.6;
  });
  return (
    <group ref={satellite} position={[-15, 15, -26]}>
      <mesh>
        <boxGeometry args={[0.8, 0.6, 0.8]} />
        <meshStandardMaterial color="#b8c0c6" metalness={0.55} roughness={0.35} />
      </mesh>
      {[-1.3, 1.3].map((x) => (
        <mesh key={x} position={[x, 0, 0]}>
          <boxGeometry args={[1.6, 0.04, 0.8]} />
          <meshStandardMaterial color="#254c60" metalness={0.6} roughness={0.3} emissive="#0d3242" emissiveIntensity={0.6} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.6]} rotation={[0.6, 0, 0]}>
        <sphereGeometry args={[0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2.4]} />
        <meshStandardMaterial color="#d6dee3" side={THREE.DoubleSide} metalness={0.5} />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={3} />
      </mesh>
    </group>
  );
}

function Earth() {
  return (
    <group position={[-38, 26, -82]}>
      <mesh>
        <sphereGeometry args={[8.5, 36, 24]} />
        <meshStandardMaterial color="#4d7fa2" roughness={0.8} metalness={0.05} emissive="#123047" emissiveIntensity={0.35} />
      </mesh>
      <mesh scale={1.09}>
        <sphereGeometry args={[8.5, 32, 22]} />
        <meshBasicMaterial color="#6fd9e4" transparent opacity={0.06} side={THREE.BackSide} />
      </mesh>
      <mesh position={[3, 1.5, 7.4]}>
        <sphereGeometry args={[2.6, 16, 10]} />
        <meshStandardMaterial color="#6f9070" roughness={1} transparent opacity={0.7} />
      </mesh>
      <mesh position={[-3.2, -2.4, 7]}>
        <sphereGeometry args={[1.9, 14, 10]} />
        <meshStandardMaterial color="#6a8a6b" roughness={1} transparent opacity={0.6} />
      </mesh>
    </group>
  );
}

function Dust({ reduced }: { reduced: boolean }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const array = new Float32Array(280 * 3);
    for (let i = 0; i < 280; i += 1) {
      array[i * 3] = (hash2(i, 1) - 0.5) * 50;
      array[i * 3 + 1] = hash2(i, 2) * 10;
      array[i * 3 + 2] = (hash2(i, 3) - 0.5) * 40 - 4;
    }
    return array;
  }, []);
  useFrame((_, delta) => {
    if (!ref.current || reduced) return;
    ref.current.rotation.y += delta * 0.012;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.07} color="#cfd8de" transparent opacity={0.35} depthWrite={false} />
    </points>
  );
}

function Rig() {
  const { camera, pointer } = useThree();
  const reduced = useReducedMotion();
  useFrame((state) => {
    if (reduced) {
      camera.position.set(0, 5.2, 19);
      camera.lookAt(1.5, 1.5, -6);
      return;
    }
    const targetX = pointer.x * 1.5 + Math.sin(state.clock.elapsedTime * 0.08) * 0.5;
    const targetY = 5.2 + pointer.y * 0.5;
    camera.position.x += (targetX - camera.position.x) * 0.02;
    camera.position.y += (targetY - camera.position.y) * 0.02;
    camera.lookAt(1.8, 1.4, -6);
  });
  return null;
}

export function LandingScene() {
  const reduced = useReducedMotion();
  return (
    <Canvas
      dpr={[0.9, 1.6]}
      camera={{ position: [0, 5.2, 19], fov: 42, near: 0.5, far: 300 }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <color attach="background" args={["#05080d"]} />
      <fog attach="fog" args={["#060a10", 30, 130]} />
      <ambientLight intensity={0.22} color="#9fb9c7" />
      <directionalLight position={[16, 22, 10]} intensity={2.1} color="#fff1dc" />
      <directionalLight position={[-14, 8, -6]} intensity={0.5} color="#5fd4e2" />
      <Stars radius={150} depth={60} count={reduced ? 600 : 1400} factor={4} saturation={0} fade speed={reduced ? 0 : 0.35} />
      <Earth />
      <Terrain />
      <group position={[4, 0, -10]} rotation-y={0.1}>
        <Habitat position={[-3.4, 0, 0]} />
        <Habitat position={[3.2, 0, -3]} rotation={0.5} />
        <Dome position={[7.8, 0.1, 2.4]} />
        <SolarRow position={[-8, 0, -4]} rotation={0.3} />
        <SolarRow position={[-4, 0, -8.5]} rotation={-0.2} phase={1} />
        <SolarRow position={[8.5, 0, -7]} rotation={0.5} phase={2} />
        <Antenna position={[0.5, 0, -9.5]} />
        <group position={[0, 0.03, 0]}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[10.5, 11, 48]} />
            <meshBasicMaterial color={ACCENT} transparent opacity={0.25} side={THREE.DoubleSide} />
          </mesh>
        </group>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 10, 0.35, 0]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2.5} />
          </mesh>
        ))}
      </group>
      <Rover position={[-10, 0, -2]} />
      <Satellite />
      <Dust reduced={Boolean(reduced)} />
      <Rig />
    </Canvas>
  );
}
