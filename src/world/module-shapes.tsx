import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ModuleKind } from "@/sim/types";
import { specOf } from "@/sim/catalog";

const ACCENT = "#6fd9e4";
const METAL = "#7e8893";
const DARK = "#2b323b";

function Pad({ w, d }: { w: number; d: number }) {
  return (
    <mesh position={[0, 0.06, 0]}>
      <boxGeometry args={[w + 0.5, 0.12, d + 0.5]} />
      <meshStandardMaterial color="#252b33" roughness={0.95} metalness={0.1} />
    </mesh>
  );
}

function Solar({ dust, powered }: { dust: number; powered: number }) {
  const panelColor = useMemo(
    () => new THREE.Color("#16384f").lerp(new THREE.Color("#7b7268"), Math.min(1, dust * 1.2)),
    [dust],
  );
  const mast = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (!mast.current) return;
    const drift = Math.sin(state.clock.elapsedTime * 0.08) * 0.02;
    mast.current.rotation.y = -0.55 + drift;
  });
  return (
    <group>
      <Pad w={7} d={4} />
      <mesh position={[0, 1.1, 0]} castShadow={false}>
        <cylinderGeometry args={[0.16, 0.22, 2.2, 8]} />
        <meshStandardMaterial color={METAL} roughness={0.7} metalness={0.4} />
      </mesh>
      <group ref={mast} position={[0, 2.1, 0]} rotation={[-0.42, 0, 0]}>
        <mesh>
          <boxGeometry args={[6.4, 0.1, 3.4]} />
          <meshStandardMaterial color="#3a424b" roughness={0.6} metalness={0.35} />
        </mesh>
        {[-2.1, 0, 2.1].map((x) => (
          <mesh key={x} position={[x, 0.09, 0]}>
            <boxGeometry args={[2, 0.06, 3.1]} />
            <meshStandardMaterial
              color={panelColor}
              roughness={0.32}
              metalness={0.55}
              emissive={powered > 0.4 ? "#0b3a4a" : "#000000"}
              emissiveIntensity={powered > 0.4 ? 0.6 : 0}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Habitat({ powered }: { powered: number }) {
  return (
    <group>
      <Pad w={6} d={4} />
      <mesh position={[-1.4, 0.5, -1]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.25, 1, 0.25]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <mesh position={[1.4, 0.5, 1]}>
        <boxGeometry args={[0.25, 1, 0.25]} />
        <meshStandardMaterial color={DARK} />
      </mesh>
      <mesh position={[0, 1.75, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.45, 1.45, 5.6, 18]} />
        <meshStandardMaterial color="#b9c1c8" roughness={0.62} metalness={0.25} />
      </mesh>
      {[-1.8, -0.6, 0.6, 1.8].map((x) => (
        <mesh key={x} position={[x, 1.95, 1.34]}>
          <boxGeometry args={[0.55, 0.3, 0.06]} />
          <meshStandardMaterial
            color="#fdf6dd"
            emissive="#ffd9a0"
            emissiveIntensity={powered > 0.4 ? 1.4 : 0.05}
          />
        </mesh>
      ))}
      <mesh position={[2.95, 1.75, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.48, 1.48, 0.18, 18]} />
        <meshStandardMaterial color={ACCENT} metalness={0.4} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.3, 0]}>
        <boxGeometry args={[1.4, 0.12, 1.4]} />
        <meshStandardMaterial color="#4a545f" />
      </mesh>
    </group>
  );
}

function Airlock() {
  return (
    <group>
      <Pad w={3} d={3} />
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[1.1, 1.2, 1.6, 12]} />
        <meshStandardMaterial color="#9aa3ac" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 1.85, 0]}>
        <cylinderGeometry args={[0.85, 1.05, 0.5, 12]} />
        <meshStandardMaterial color="#727d87" />
      </mesh>
      <mesh position={[0, 0.85, 1.08]}>
        <boxGeometry args={[0.9, 1.2, 0.08]} />
        <meshStandardMaterial color="#39424c" metalness={0.5} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.75, 1.1]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function Greenhouse({ powered, health }: { powered: number; health: number }) {
  return (
    <group>
      <Pad w={7} d={4} />
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[6.2, 2.1, 3.2]} />
        <meshStandardMaterial
          color="#8fc7bd"
          transparent
          opacity={0.2}
          roughness={0.15}
          metalness={0.1}
        />
      </mesh>
      {[-2.6, -1.6, 0, 1.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]}>
          <boxGeometry args={[0.06, 2, 3.1]} />
          <meshStandardMaterial color="#5b6f6b" transparent opacity={0.5} />
        </mesh>
      ))}
      {[-1.2, 0, 1.2].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]}>
          <boxGeometry args={[0.85, 0.55, 2.4]} />
          <meshStandardMaterial
            color="#3f8a5b"
            emissive="#1f5c38"
            emissiveIntensity={0.4 + (health / 100) * 0.4 + powered * 0.2}
            roughness={0.8}
          />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 0]}>
        <boxGeometry args={[6.3, 0.1, 3.3]} />
        <meshStandardMaterial color="#95a5a2" transparent opacity={0.4} />
      </mesh>
      <pointLight
        position={[0, 1.6, 0]}
        color="#8ef0c4"
        intensity={powered > 0.4 ? 0.9 : 0}
        distance={9}
      />
    </group>
  );
}

function WaterTank() {
  return (
    <group>
      <Pad w={4} d={4} />
      <mesh position={[0, 1.6, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 3, 20]} />
        <meshStandardMaterial color="#8b959e" roughness={0.55} metalness={0.35} />
      </mesh>
      <mesh position={[0, 2.5, 0]}>
        <cylinderGeometry args={[1.53, 1.53, 0.3, 20]} />
        <meshStandardMaterial color="#4a7d8b" emissive="#2c5f6d" emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 3.2, 0]}>
        <cylinderGeometry args={[0.9, 1.1, 0.24, 16]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
    </group>
  );
}

function Battery() {
  return (
    <group>
      <Pad w={4} d={3} />
      {[-0.85, 0.85].map((x) => (
        <group key={x} position={[x, 0.85, 0]}>
          <mesh>
            <boxGeometry args={[1.35, 1.6, 1.5]} />
            <meshStandardMaterial color="#3d454f" roughness={0.75} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.77]}>
            <boxGeometry args={[0.16, 1.15, 0.04]} />
            <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={1.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Fission() {
  const rotor = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (rotor.current) rotor.current.rotation.y += delta * 0.25;
  });
  return (
    <group>
      <Pad w={5} d={5} />
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[1.25, 1.45, 2.2, 18]} />
        <meshStandardMaterial color="#6c6a61" roughness={0.85} metalness={0.25} />
      </mesh>
      <group ref={rotor} position={[0, 2.4, 0]}>
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((angle) => (
          <mesh key={angle} position={[Math.cos(angle) * 1.4, 0, Math.sin(angle) * 1.4]} rotation={[0, -angle, 0]}>
            <boxGeometry args={[0.9, 1.3, 0.08]} />
            <meshStandardMaterial color="#4d535b" metalness={0.5} roughness={0.5} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 3, 0]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshStandardMaterial color="#e7b45b" emissive="#e7b45b" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function Distribution() {
  return (
    <group>
      <Pad w={3} d={3} />
      {[-0.8, 0, 0.8].map((x) => (
        <group key={x} position={[x, 0.8, 0]}>
          <mesh>
            <boxGeometry args={[0.6, 1.5, 1.1]} />
            <meshStandardMaterial color="#4b5560" metalness={0.35} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.25, 0.56]}>
            <boxGeometry args={[0.2, 0.08, 0.03]} />
            <meshStandardMaterial color="#74c9a4" emissive="#74c9a4" emissiveIntensity={1.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Oxygen() {
  return (
    <group>
      <Pad w={4} d={3} />
      {[-0.8, 0.8].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.65, 0.65, 2.6, 14]} />
          <meshStandardMaterial color="#9aa4ad" metalness={0.4} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 0.65, 1]}>
        <boxGeometry args={[1.6, 1, 1]} />
        <meshStandardMaterial color="#4d6a72" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.9, 0]}>
        <boxGeometry args={[3.2, 0.12, 1.2]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
    </group>
  );
}

function Scrubber() {
  return (
    <group>
      <Pad w={3} d={3} />
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[2.2, 1.8, 2]} />
        <meshStandardMaterial color="#556670" roughness={0.7} metalness={0.2} />
      </mesh>
      {[0.5, 0.1, -0.3].map((y) => (
        <mesh key={y} position={[0, 1 + y, 1.02]}>
          <boxGeometry args={[1.7, 0.13, 0.05]} />
          <meshStandardMaterial color="#2b353d" />
        </mesh>
      ))}
      <mesh position={[0.9, 1.85, 0.9]}>
        <boxGeometry args={[0.18, 0.3, 0.18]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={1.4} />
      </mesh>
    </group>
  );
}

function Recycler() {
  return (
    <group>
      <Pad w={4} d={3} />
      <mesh position={[-0.5, 0.9, 0]}>
        <boxGeometry args={[2.2, 1.7, 1.9]} />
        <meshStandardMaterial color="#4e6570" roughness={0.75} metalness={0.25} />
      </mesh>
      <mesh position={[1.4, 1, 0]}>
        <cylinderGeometry args={[0.45, 0.45, 1.9, 14]} />
        <meshStandardMaterial color="#8f9aa3" metalness={0.4} roughness={0.5} />
      </mesh>
      <mesh position={[0.55, 1.6, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.12, 0.12, 1.7, 8]} />
        <meshStandardMaterial color="#3f5b64" />
      </mesh>
    </group>
  );
}

function Atmo() {
  return (
    <group>
      <Pad w={2} d={2} />
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 2.1, 6]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
      <mesh position={[0, 2.25, 0]}>
        <boxGeometry args={[0.45, 0.35, 0.3]} />
        <meshStandardMaterial color="#5c6a75" />
      </mesh>
      <mesh position={[0, 2.48, 0]}>
        <sphereGeometry args={[0.06, 8, 8]} />
        <meshStandardMaterial color="#74c9a4" emissive="#74c9a4" emissiveIntensity={2} />
      </mesh>
    </group>
  );
}

function Hydroponics() {
  return (
    <group>
      <Pad w={4} d={3} />
      {[0.5, 1.1, 1.7].map((y) => (
        <group key={y}>
          <mesh position={[0, y, 0]}>
            <boxGeometry args={[3.2, 0.14, 2.2]} />
            <meshStandardMaterial color="#546b62" roughness={0.7} />
          </mesh>
          <mesh position={[0, y + 0.16, 0]}>
            <boxGeometry args={[2.9, 0.18, 1.9]} />
            <meshStandardMaterial color="#4f9b63" emissive="#2c6b3e" emissiveIntensity={0.8} roughness={0.8} />
          </mesh>
        </group>
      ))}
      <mesh position={[-1.6, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.1, 2.2]} />
        <meshStandardMaterial color="#8899a2" />
      </mesh>
      <mesh position={[1.6, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.1, 2.2]} />
        <meshStandardMaterial color="#8899a2" />
      </mesh>
    </group>
  );
}

function FoodStore() {
  return (
    <group>
      <Pad w={3} d={3} />
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[2.4, 1.7, 2.1]} />
        <meshStandardMaterial color="#8a918a" roughness={0.85} />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <boxGeometry args={[2.5, 0.12, 2.2]} />
        <meshStandardMaterial color="#5e6862" />
      </mesh>
      <mesh position={[0.9, 1.1, 1.06]}>
        <boxGeometry args={[0.5, 0.9, 0.04]} />
        <meshStandardMaterial color="#c7d0c9" />
      </mesh>
    </group>
  );
}

function Drill() {
  const bit = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (bit.current) bit.current.rotation.y += delta * 1.4;
  });
  return (
    <group>
      <Pad w={4} d={4} />
      {[0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].map((angle) => (
        <mesh
          key={angle}
          position={[Math.cos(angle) * 1.1, 1.2, Math.sin(angle) * 1.1]}
          rotation={[0, -angle, 0.18]}
        >
          <boxGeometry args={[0.14, 2.4, 0.14]} />
          <meshStandardMaterial color="#6f7a83" metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 1.7, 0]}>
        <boxGeometry args={[1.5, 1.1, 1.5]} />
        <meshStandardMaterial color="#7c6d5b" roughness={0.8} />
      </mesh>
      <mesh ref={bit} position={[0, 2.1, 0]}>
        <coneGeometry args={[0.26, 1.1, 8]} />
        <meshStandardMaterial color="#aeb6bd" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.55, 0.7, 0.5, 12]} />
        <meshStandardMaterial color="#4a4f56" />
      </mesh>
    </group>
  );
}

function Lab() {
  return (
    <group>
      <Pad w={6} d={4} />
      <mesh position={[0, 1.55, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[1.25, 1.25, 4.8, 16]} />
        <meshStandardMaterial color="#aab3bb" roughness={0.6} metalness={0.25} />
      </mesh>
      <mesh position={[0, 2.9, 0]}>
        <boxGeometry args={[2.4, 0.12, 2.4]} />
        <meshStandardMaterial color="#4e5761" />
      </mesh>
      <mesh position={[0, 3.35, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1, 6]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
      <mesh position={[0, 3.85, 0]}>
        <sphereGeometry args={[0.16, 8, 8]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={2} />
      </mesh>
      {[-1.2, 0, 1.2].map((x) => (
        <mesh key={x} position={[x, 1.8, 1.23]}>
          <boxGeometry args={[0.55, 0.3, 0.05]} />
          <meshStandardMaterial color="#dff7ff" emissive="#a7e9f4" emissiveIntensity={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Comms() {
  const dish = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (dish.current) dish.current.rotation.y += delta * 0.18;
  });
  return (
    <group>
      <Pad w={4} d={4} />
      <mesh position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.12, 0.2, 2.8, 8]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
      </mesh>
      <group ref={dish} position={[0, 2.9, 0]} rotation={[0.5, 0, 0]}>
        <mesh>
          <sphereGeometry args={[1.1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
          <meshStandardMaterial color="#c3cbd2" side={THREE.DoubleSide} metalness={0.35} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 0.7, 6]} />
          <meshStandardMaterial color="#4c545c" />
        </mesh>
      </group>
      <mesh position={[0.9, 0.6, 0.6]}>
        <boxGeometry args={[0.7, 0.9, 0.7]} />
        <meshStandardMaterial color="#4f5c66" />
      </mesh>
    </group>
  );
}

function Geology() {
  return (
    <group>
      <Pad w={4} d={3} />
      <mesh position={[0, 0.85, 0]}>
        <boxGeometry args={[2.7, 1.5, 2]} />
        <meshStandardMaterial color="#7f7a6c" roughness={0.9} />
      </mesh>
      <mesh position={[0.9, 1.7, 0.6]}>
        <cylinderGeometry args={[0.05, 0.05, 1.4, 6]} />
        <meshStandardMaterial color={METAL} />
      </mesh>
      <mesh position={[0.9, 2.45, 0.6]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshStandardMaterial color="#e7b45b" emissive="#e7b45b" emissiveIntensity={1.8} />
      </mesh>
      {[-0.8, 0, 0.8].map((x) => (
        <mesh key={x} position={[x, 0.3, 1.3]}>
          <dodecahedronGeometry args={[0.28, 0]} />
          <meshStandardMaterial color="#6a6255" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Regolith() {
  return (
    <group>
      <Pad w={6} d={5} />
      <mesh position={[-0.8, 1, 0]}>
        <boxGeometry args={[3, 1.8, 3]} />
        <meshStandardMaterial color="#7e7164" roughness={0.95} />
      </mesh>
      <mesh position={[1.5, 0.7, 0]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[3.4, 0.35, 1.2]} />
        <meshStandardMaterial color="#4f5257" metalness={0.4} />
      </mesh>
      <mesh position={[-2.4, 1.2, 1.4]} rotation={[0, 0.4, 0.3]}>
        <boxGeometry args={[0.18, 2.4, 0.18]} />
        <meshStandardMaterial color="#5a5f65" metalness={0.4} />
      </mesh>
      <mesh position={[-2.9, 0.3, 1.8]}>
        <sphereGeometry args={[0.7, 10, 8]} />
        <meshStandardMaterial color="#8b7b67" roughness={1} />
      </mesh>
    </group>
  );
}

function Workshop() {
  return (
    <group>
      <Pad w={5} d={4} />
      <mesh position={[0, 1.1, 0]}>
        <boxGeometry args={[4.2, 2.1, 3.2]} />
        <meshStandardMaterial color="#787c78" roughness={0.8} metalness={0.2} />
      </mesh>
      {[-1.4, 0, 1.4].map((x) => (
        <mesh key={x} position={[x, 2.4, 0]}>
          <boxGeometry args={[0.14, 0.5, 3.3]} />
          <meshStandardMaterial color="#4c5156" metalness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 1.63]}>
        <boxGeometry args={[2.8, 0.12, 0.08]} />
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.8} />
      </mesh>
      <mesh position={[2.6, 0.6, 1]}>
        <boxGeometry args={[0.9, 1.1, 0.8]} />
        <meshStandardMaterial color="#6b6257" />
      </mesh>
    </group>
  );
}

function Medical() {
  return (
    <group>
      <Pad w={4} d={3} />
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 1.8, 16]} />
        <meshStandardMaterial color="#a5adb6" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.25, 1.32]}>
        <boxGeometry args={[0.5, 0.16, 0.05]} />
        <meshStandardMaterial color="#f0726f" emissive="#f0726f" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 1.25, 1.32]}>
        <boxGeometry args={[0.16, 0.5, 0.05]} />
        <meshStandardMaterial color="#f0726f" emissive="#f0726f" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <boxGeometry args={[1.6, 0.1, 1.6]} />
        <meshStandardMaterial color="#555f69" />
      </mesh>
    </group>
  );
}

function Shelter() {
  return (
    <group>
      <Pad w={3} d={3} />
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[1.8, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#8b8272" roughness={1} />
      </mesh>
      <mesh position={[0, 0.25, 1.55]}>
        <boxGeometry args={[0.8, 1, 0.3]} />
        <meshStandardMaterial color="#4c5150" metalness={0.4} />
      </mesh>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <mesh key={i} position={[Math.cos((i / 6) * Math.PI * 2) * 2, 0.15, Math.sin((i / 6) * Math.PI * 2) * 2]}>
          <dodecahedronGeometry args={[0.35, 0]} />
          <meshStandardMaterial color="#6e6454" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

export function ModuleShape({
  kind,
  dust = 0,
  powered = 1,
  health = 100,
}: {
  kind: ModuleKind;
  dust?: number;
  powered?: number;
  health?: number;
}) {
  switch (kind) {
    case "solar":
      return <Solar dust={dust} powered={powered} />;
    case "habitat":
      return <Habitat powered={powered} />;
    case "airlock":
      return <Airlock />;
    case "greenhouse":
      return <Greenhouse powered={powered} health={health} />;
    case "watertank":
      return <WaterTank />;
    case "battery":
      return <Battery />;
    case "fission":
      return <Fission />;
    case "distribution":
      return <Distribution />;
    case "oxygen":
      return <Oxygen />;
    case "scrubber":
      return <Scrubber />;
    case "recycler":
      return <Recycler />;
    case "atmo":
      return <Atmo />;
    case "hydroponics":
      return <Hydroponics />;
    case "foodstore":
      return <FoodStore />;
    case "drill":
      return <Drill />;
    case "lab":
      return <Lab />;
    case "comms":
      return <Comms />;
    case "geology":
      return <Geology />;
    case "regolith":
      return <Regolith />;
    case "workshop":
      return <Workshop />;
    case "medical":
      return <Medical />;
    case "shelter":
      return <Shelter />;
    default:
      return (
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[specOf(kind).footprint[0], 2, specOf(kind).footprint[1]]} />
          <meshStandardMaterial color="#66707a" />
        </mesh>
      );
  }
}

export function labelHeightOf(kind: ModuleKind): number {
  const heights: Partial<Record<ModuleKind, number>> = {
    solar: 4.2,
    habitat: 4.6,
    airlock: 2.8,
    greenhouse: 3.4,
    watertank: 4.2,
    battery: 2.9,
    fission: 4,
    distribution: 2.6,
    oxygen: 3,
    scrubber: 2.9,
    recycler: 2.8,
    atmo: 3.1,
    hydroponics: 2.9,
    foodstore: 2.8,
    drill: 3.6,
    lab: 4.6,
    comms: 4.6,
    geology: 3.6,
    regolith: 3.6,
    workshop: 3.5,
    medical: 3.1,
    shelter: 2.8,
  };
  return heights[kind] ?? 2.8;
}
