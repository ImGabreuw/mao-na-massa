import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";

const { sin, cos, PI, max, min } = Math;
function ease(t: number) {
  const v = Math.min(1, Math.max(t, 0));
  return v * v * (3 - 2 * v);
}
type Props = { index: number; frame: number };
function Camera() {
  const { camera, gl, invalidate } = useThree();
  useEffect(() => {
    const control = new OrbitControls(camera, gl.domElement);
    control.enablePan = false;
    control.minDistance = 4;
    control.maxDistance = 10;
    control.maxPolarAngle = 1.46;
    control.target.set(0, 0.92, 0);
    control.addEventListener("change", () => invalidate());
    control.update();
    return () => control.dispose();
  }, [camera, gl, invalidate]);
  return null;
}

// Bend a strip around a rolling hinge. Its cross-sections follow the
// tangent of the arc, so the lifted lip actually turns over.
function fold(
  x: number,
  y: number,
  z: number,
  stretch: number,
  angle: number,
  thin: boolean,
) {
  const R = 0.345;
  const L = 2.08 + stretch * 1.25;
  const u = (y + 1) / 2;
  const d = max(0, u - 0.39) * L;
  const a = min(angle, d / R);
  const tail = d - R * a;
  const radius = 0.455 - 0.155 * stretch;
  const thickness = z * radius * (thin ? 1 - 0.44 * ease((u - 0.39) * 2) : 1);
  const height = radius + R * (1 - cos(a)) + tail * sin(a) + thickness * cos(a);
  const depth =
    (0.39 - min(0.39, u)) * L -
    0.49 -
    R * sin(a) -
    tail * cos(a) +
    thickness * sin(a);
  return [
    x * (1.18 - 0.22 * stretch) * (thin ? 1 - 0.22 * u : 1),
    height,
    depth,
  ];
}

function Surface({ index, frame }: Props) {
  const geo = useMemo(() => {
    const shape = new THREE.SphereGeometry(1, 72, 72);
    shape.setAttribute(
      "color",
      new THREE.BufferAttribute(
        new Float32Array(shape.attributes.position.count * 4),
        4,
      ),
    );
    return shape;
  }, []);
  const rest = useMemo(() => geo.attributes.position.array.slice(), [geo]);
  const group = useRef<THREE.Group>(null!);
  const { invalidate } = useThree();
  useEffect(() => {
    const t = 3 * frame,
      first = ease(t),
      second = ease(t - 1),
      third = ease(t - 2);
    const position = geo.attributes.position,
      color = geo.attributes.color;
    const turn =
      index === 0
        ? third
        : index === 1
          ? ease((t - 2.4) / 0.6)
          : index === 2
            ? third
            : 0;
    group.current.rotation.y = (-PI / 2) * turn;
    group.current.position.z = index === 2 ? -0.48 + second * 0.99 : 0;
    for (let i = 0; i < position.count; i++) {
      const x = rest[i * 3],
        y = rest[i * 3 + 1],
        z = rest[i * 3 + 2];
      let X = x,
        Y = y,
        Z = z,
        alpha = 1;
      if (index < 2) {
        const lift =
          index === 0 ? second : second * 0.52 + ease((t - 2) / 0.45) * 0.48;
        [X, Y, Z] = fold(
          x,
          y,
          z,
          index === 0 ? first : 0.18 * first + 0.82 * second,
          PI * lift,
          index === 1,
        );
      } else if (index === 2) {
        const theta = Math.atan2(z, x);
        const crease = (1 - first) * 0.15 * cos(5 * theta) * (1 - y * y);
        const size = 1.23 - 0.23 * first - 0.14 * second + crease;
        const tuck = (1 - first) * 0.22 * max(0, -y);
        X = x * (size + tuck);
        Z = z * (size + tuck);
        Y =
          (1 + y) * (0.43 + 0.1 * first + 0.14 * second) +
          0.23 * (1 - first) * max(0, -y);
      } else {
        const pull = 0.18 * first + 0.67 * second + 0.15 * third;
        const center = ease((1 - x * x - y * y) * 1.75);
        X = x * (0.71 + 1.11 * pull);
        Y = 1.06 + y * (0.52 + 0.42 * pull);
        Z = z * (0.34 - 0.21 * pull - 0.118 * center * pull);
        alpha = 1 - 0.84 * center * pull;
      }
      const speckle =
        (0.5 + 0.5 * sin(124 * x + 71 * z) * sin(93 * y + 107 * x)) * 0.04;
      color.setXYZW(i, 1 - speckle, 0.79 - speckle, 0.48 - speckle, alpha);
      position.setXYZ(i, X, Y, Z);
    }
    position.needsUpdate = true;
    color.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    invalidate();
  }, [frame, index, rest, geo, invalidate]);
  return (
    <group ref={group}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.9}
          transparent={index === 3}
          side={THREE.FrontSide}
        />
      </mesh>
    </group>
  );
}

type Point = [number, number, number];
function Arrow({ points }: { points: Point[] }) {
  const line = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
  );
  const tip = line.getPoint(1),
    dir = line.getTangent(1);
  return (
    <group>
      <mesh>
        <tubeGeometry args={[line, 28, 0.037, 10, false]} />
        <meshBasicMaterial color="#ab311c" />
      </mesh>
      <mesh
        position={tip}
        quaternion={new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir,
        )}
      >
        <coneGeometry args={[0.13, 0.28, 16]} />
        <meshBasicMaterial color="#ab311c" />
      </mesh>
    </group>
  );
}
function Direction({ index, stage }: { index: number; stage: number }) {
  if (index === 3)
    return (
      <>
        {[-1, 1].map((s) => (
          <Arrow
            key={s}
            points={[
              [1.68 * s, 1, 0],
              [2.06 * s, 1, 0],
              [2.38 * s, 1, 0],
            ]}
          />
        ))}
      </>
    );
  if (stage === 2 && index !== 1)
    return (
      <Arrow
        points={[
          [1.4, 0.16, -0.6],
          [1.56, 0.16, 0.4],
          [1, 0.16, 1.36],
          [0.04, 0.16, 1.65],
        ]}
      />
    );
  if (index === 2)
    return (
      <>
        {[-1, 1].map((s) => (
          <Arrow
            key={s}
            points={
              stage === 0
                ? [
                    [1.58 * s, 0.92, -0.3],
                    [1.53 * s, 0.38, 0.08],
                    [1.02 * s, 0.1, 0.2],
                  ]
                : [
                    [1.29 * s, 0.35, -0.79],
                    [1.26 * s, 0.35, 0.08],
                    [1.25 * s, 0.35, 0.98],
                  ]
            }
          />
        ))}
      </>
    );
  if (index === 0 && stage === 0)
    return (
      <Arrow
        points={[
          [0.05, 1.2, 0.7],
          [0.05, 1, 0.05],
          [0.05, 0.83, -1.52],
        ]}
      />
    );
  if (index === 1 && stage < 2)
    return (
      <Arrow
        points={[
          [1.1, 0.3, -1.32],
          [1.11, 1.12, -1.59],
          [1.1, 1.95, -1.33],
        ]}
      />
    );
  return (
    <Arrow
      points={[
        [1.17, 0.7, -1.43],
        [1.17, 1.7, -1],
        [1.17, 1.65, -0.1],
        [1.17, 1.13, 0.53],
      ]}
    />
  );
}
export default function Dough(props: Props) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      shadows
      camera={{
        position: props.index === 3 ? [0.6, 1.7, 6.1] : [3.7, 3.9, 4.4],
        fov: 34,
      }}
      gl={{ preserveDrawingBuffer: true, antialias: true }}
    >
      <color attach="background" args={["#e7d9bf"]} />
      <hemisphereLight intensity={1.55} groundColor="#a98362" />
      <directionalLight
        castShadow
        position={[-3, 6, 3]}
        intensity={2.45}
        shadow-normalBias={0.025}
        shadow-mapSize={[1024, 1024]}
      />
      <Camera />
      <Surface {...props} />
      <Direction
        index={props.index}
        stage={Math.min(2, Math.floor(props.frame * 3))}
      />
      {props.index === 3 && (
        <group position={[0, 1, -0.8]}>
          {[-1, 0, 1].map((i) => (
            <mesh key={i} position={[i * 0.72, 0, 0]}>
              <boxGeometry args={[0.12, 3, 0.12]} />
              <meshStandardMaterial color="#86704e" />
            </mesh>
          ))}
        </group>
      )}
      <mesh rotation={[-PI / 2, 0, 0]} receiveShadow position={[0, -0.025, 0]}>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#ddc9a8" />
      </mesh>
      <gridHelper args={[20, 32, "#b6a285", "#bfae94"]} />
    </Canvas>
  );
}
