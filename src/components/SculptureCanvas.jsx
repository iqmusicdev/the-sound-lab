import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { BoxGeometry } from "three";

const CUBE = new BoxGeometry(1.4, 1.4, 1.4);

function TestCube({ pointer }) {
  const group = useRef(null);
  const reduceMotion = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );

  // useFrame corre en cada frame: lee la posición suavizada del cursor sin re-renderizar React.
  useFrame((state) => {
    const idle = reduceMotion ? 0 : state.clock.elapsedTime * 0.15;
    group.current.rotation.y = idle + pointer.current.x * 1.2;
    group.current.rotation.x = 0.35 + pointer.current.y * 0.9;
  });

  return (
    <group ref={group}>
      <mesh geometry={CUBE}>
        <meshStandardMaterial color="#14161b" roughness={0.55} metalness={0.3} />
      </mesh>
      <lineSegments>
        <edgesGeometry args={[CUBE]} />
        <lineBasicMaterial color="#a6b9ff" />
      </lineSegments>
    </group>
  );
}

export default function SculptureCanvas({ pointer, onReady }) {
  return (
    <div className="stage-canvas">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 0, 5], fov: 35 }}
        gl={{ antialias: true, powerPreference: "high-performance" }}
        onCreated={onReady}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[3, 4, 5]} intensity={1.4} />
        <TestCube pointer={pointer} />
      </Canvas>
    </div>
  );
}