"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Mesh, Group, BoxGeometry, PlaneGeometry, CylinderGeometry, MeshStandardMaterial, ShaderMaterial, Color } from "three";
import { crtVertexShader, crtFragmentShader } from "../../lib/three/crt-shader";

interface CrtMonitor3DProps {
  power?: boolean;
  onPowerToggle?: () => void;
  phosphorColor?: [number, number, number];
  screenContent?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: number | [number, number, number];
}

export function CrtMonitor3D({
  power = false,
  onPowerToggle,
  phosphorColor = [0.3, 0.5, 0.3],
  screenContent,
}: CrtMonitor3DProps) {
  const groupRef = useRef<Group>(null);
  const screenRef = useRef<Mesh>(null);
  const [isPowered, setIsPowered] = useState(power);
  const timeRef = useRef(0);

  useFrame((state) => {
    timeRef.current += state.clock.getDelta();
    if (screenRef.current && screenRef.current.material) {
      (screenRef.current.material as ShaderMaterial).uniforms.time.value = timeRef;
      (screenRef.current.material as ShaderMaterial).uniforms.power.value = isPowered ? 1 : 0;
    }
  });

  const handleClick = () => {
    const next = !isPowered;
    setIsPowered(next);
    onPowerToggle?.();
  };

  const bodyMaterial = new MeshStandardMaterial({
    color: 0x121412,
    roughness: 0.85,
    metalness: 0.25,
  });

  const bezelMaterial = new MeshStandardMaterial({
    color: 0x1a1b1a,
    roughness: 0.7,
    metalness: 0.4,
  });

  const standMaterial = new MeshStandardMaterial({
    color: 0x161716,
    roughness: 0.8,
    metalness: 0.3,
  });

  const screenMaterial = new ShaderMaterial({
    vertexShader: crtVertexShader,
    fragmentShader: crtFragmentShader,
    uniforms: {
      time: { value: 0 },
      power: { value: isPowered ? 1 : 0 },
      phosphorColor: { value: new Color(phosphorColor[0], phosphorColor[1], phosphorColor[2]) },
    },
    transparent: false,
  });

  return (
    <group ref={groupRef} onClick={handleClick} cursor="pointer">
      {/* CRT base/body */}
      <mesh geometry={new BoxGeometry(1.5, 1.3, 0.85)} material={bodyMaterial} castShadow receiveShadow position={[0, 0.45, 0]} />
      {/* Bezel ring */}
      <mesh geometry={new BoxGeometry(1.42, 1.22, 0.06)} material={bezelMaterial} position={[0, 0.45, 0.42]} />
      {/* Screen */}
      <mesh
        ref={screenRef}
        geometry={new PlaneGeometry(1.32, 1.12)}
        material={screenMaterial}
        position={[0, 0.45, 0.455]}
        castShadow
        receiveShadow
      />
      {/* Stand neck */}
      <mesh
        geometry={new CylinderGeometry(0.05, 0.05, 0.35, 12)}
        material={standMaterial}
        position={[0, 0.27, 0.1]}
        rotation={[-Math.PI / 2, 0, 0]}
        castShadow
        receiveShadow
      />
      {/* Stand base */}
      <mesh geometry={new CylinderGeometry(0.5, 0.5, 0.06, 24)} material={standMaterial} position={[0, 0.09, 0]} castShadow receiveShadow />
      {/* Power indicator light */}
      <mesh
        geometry={new CylinderGeometry(0.03, 0.03, 0.02, 8)}
        material={new MeshStandardMaterial({
          color: isPowered ? 0x4a7c59 : 0x333333,
          emissive: isPowered ? 0x4a7c59 : 0x111111,
          emissiveIntensity: isPowered ? 2 : 0.5,
        })}
        position={[0.55, 1.02, 0.55]}
        castShadow
      />
    </group>
  );
}
