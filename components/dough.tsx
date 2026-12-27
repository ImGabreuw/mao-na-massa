import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useRef, useMemo, useEffect } from "react";
import * as THREE from "three";

function Camera() {
  const { camera, gl } = useThree();
  useEffect(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.target.set(0, 0.6, 0);
    c.maxPolarAngle = 1.52;
    c.enablePan = false;
    c.minDistance = 3.3;
    c.maxDistance = 9;
    c.update();
    return () => c.dispose();
  }, [camera, gl]);
  return null;
}
function Hand({ side }: { side: number }) {
  return (
    <group scale={[side, 1, 1]}>
      {[
        [0, 0, 0, 0.39, 0.18, 0.43],
        [0.06, 0.06, 0.4, 0.29, 0.19, 0.36],
        [-0.35, -0.04, -0.12, 0.15, 0.15, 0.29],
        ...Array.from({ length: 4 }, (_, i) => [
          (i - 1.5) * 0.176,
          -0.02,
          -0.51,
          0.104,
          0.108,
          [0.34, 0.38, 0.34, 0.27][i],
        ]),
      ].map(([x, y, z, a, b, c], i) => (
        <mesh
          key={i}
          castShadow
          position={[x, y, z]}
          rotation={[i > 2 ? -0.13 : 0, i === 2 ? 0.52 : 0, 0]}
          scale={[a, b, c]}
        >
          <sphereGeometry args={[1, 20, 16]} />
          <meshStandardMaterial color="#cb8058" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}
function Motion({
  index,
  speed,
  frame,
}: {
  index: number;
  speed: number;
  frame: number | null;
}) {
  const mesh = useRef<THREE.Mesh>(null!),
    hands = useRef<THREE.Group>(null!),
    phase = useRef(0);
  const shape = useMemo(() => new THREE.SphereGeometry(1, 64, 40), []);
  const rest = useMemo(() => shape.attributes.position.array.slice(), [shape]);
  useFrame((_, dt) => {
    phase.current = (phase.current + (Math.min(0.06, dt) * speed) / 4) % 1;
    const p = frame ?? phase.current,
      t = p * 2 * Math.PI,
      f = (1 - Math.cos(t)) / 2;
    const pos = shape.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1],
        z = rest[3 * i + 2];
      let X = x * 1.18,
        Y = (1 + y) * 0.48,
        Z = z * 0.92;
      if (index === 0) {
        Z = z * (0.94 + 0.47 * f) - 0.36 * f;
        Y *= 1 - 0.34 * f;
        X *= 1 + 0.09 * f;
      }
      if (index === 1) {
        const edge = Math.max(0, (z + 0.2) / 1.2),
          bend = Math.PI * f * edge;
        Z = z * (1 + 0.35 * Math.sin(t)) - 0.98 * edge * (1 - Math.cos(bend));
        Y += edge * (0.88 * Math.sin(bend) + 0.53 * f);
        X *= 1 - 0.24 * f * edge;
      }
      if (index === 2) {
        X = x * (1.16 - 0.33 * f);
        Z = z * (1 - 0.17 * f) + 0.32 * Math.sin(t);
        Y = (1 + y) * (0.45 + 0.23 * f);
      }
      if (index === 3) {
        X = x * (1 + f);
        Y = 1.15 + y * (0.68 + 0.4 * f);
        Z = z * (0.38 - 0.36 * f * (1 - x * x - y * y));
      }
      pos.setXYZ(i, X, Math.max(0.025, Y), Z);
    }
    pos.needsUpdate = true;
    shape.computeVertexNormals();
    hands.current.children.forEach((h, i) => {
      const s = i === 0 ? -1 : 1;
      h.rotation.set(0, 0, 0);
      if (index === 0) {
        h.position.set(s * 0.45, 1.13 - 0.32 * f, 0.32 - 0.94 * f);
        h.rotation.x = -0.18;
      }
      if (index === 1) {
        h.position.set(
          s * 0.42,
          0.82 + 0.8 * Math.sin(f * Math.PI) + 0.47 * f,
          0.92 - 1.33 * f + 0.22 * Math.sin(t),
        );
        h.rotation.x = -0.6 + f;
      }
      if (index === 2) {
        h.position.set(s * (1.19 - 0.27 * f), 0.5, 0.32 * Math.sin(t) + 0.14);
        h.rotation.z = -s * 1.25;
      }
      if (index === 3) {
        h.position.set(s * (1 + f), 1.07, 0.18);
        h.rotation.set(-1.4, 0, s * 0.32);
      }
    });
  });
  return (
    <>
      <mesh geometry={shape} ref={mesh} castShadow receiveShadow>
        <meshStandardMaterial
          color="#ffe2a4"
          roughness={0.92}
          transparent
          opacity={index === 3 ? 0.78 : 1}
        />
      </mesh>
      <group ref={hands}>
        <Hand side={-1} />
        <Hand side={1} />
      </group>
    </>
  );
}
export default function Dough(props: Parameters<typeof Motion>[0]) {
  return (
    <Canvas
      shadows
      camera={{ position: [2.4, 4.7, -4.5], fov: 40 }}
      gl={{ preserveDrawingBuffer: true }}
    >
      <color attach="background" args={["#f6e7cc"]} />
      <hemisphereLight intensity={2.1} />
      <directionalLight
        position={[3, 6, -2]}
        castShadow
        intensity={2.3}
        shadow-mapSize={[1024, 1024]}
      />
      <Camera />
      <Motion {...props} />
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#c59b70" />
      </mesh>
    </Canvas>
  );
}
