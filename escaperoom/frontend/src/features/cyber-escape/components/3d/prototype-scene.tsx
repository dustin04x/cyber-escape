"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { SpotLight, MeshStandardMaterial, PlaneGeometry, BoxGeometry } from "three";
import { CanvasWrapper } from "../../lib/three/canvas-wrapper";
import { CrtMonitor3D } from "./crt-monitor";

const FLOOR_COLOR = 0x1a1b1a;

export function PrototypeScene() {
  const lightRef = useRef<SpotLight>(null);

  useFrame((state) => {
    if (lightRef.current) {
      lightRef.current.intensity = 2 + Math.sin(state.clock.getElapsedTime() * 1.2) * 0.3;
    }
  });

  const floorMaterial = new MeshStandardMaterial({ color: FLOOR_COLOR, roughness: 0.9, metalness: 0.1 });
  const deskMaterial = new MeshStandardMaterial({ color: 0x141514, roughness: 0.85, metalness: 0.2 });

  return (
    <CanvasWrapper quality="desktop" shadows>
      <ambientLight intensity={0.35} color={0xffffff} />
      <directionalLight intensity={0.6} position={[5, 8, 5]} castShadow />
      <spotLight
        ref={lightRef}
        position={[1.2, 2.2, 1.2]}
        angle={0.55}
        penumbra={0.5}
        intensity={3}
        color={0xffeedd}
        decay={1.5}
        distance={12}
        castShadow
        shadow-map-size-width={1024}
        shadow-map-size-height={1024}
      />
      <mesh
        geometry={new PlaneGeometry(40, 40)}
        material={floorMaterial}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      />
      <mesh
        geometry={new BoxGeometry(2.2, 0.5, 1.2)}
        material={deskMaterial}
        position={[0, 0.25, 0]}
        castShadow
        receiveShadow
      />
      <mesh
        geometry={new BoxGeometry(2.35, 0.12, 1.35)}
        material={new MeshStandardMaterial({ color: 0x0c0d0c, roughness: 0.9 })}
        position={[0, 0.56, 0]}
        castShadow
        receiveShadow
      />
      <CrtMonitor3D position={[0, 0.56, 0.1]} power />
    </CanvasWrapper>
  );
}
