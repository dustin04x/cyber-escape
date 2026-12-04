"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";

export type QualityLevel = "desktop" | "medium" | "mobile";

export function useEnvironmentQuality(): QualityLevel {
  if (typeof window === "undefined") return "desktop";
  const [quality, setQuality] = useState<QualityLevel>("desktop");
  useEffect(() => {
    const dpr = window.devicePixelRatio || 1;
    const width = window.innerWidth;
    const isMobile = width <= 768 || /Mobile|Android|iPhone|iPad/.test(navigator.userAgent);
    const lowDpr = dpr < 1.5;
    if (isMobile || lowDpr) {
      setQuality("mobile");
    } else if (dpr < 2 || width <= 1200) {
      setQuality("medium");
    } else {
      setQuality("desktop");
    }
  }, []);
  return quality;
}

interface CanvasWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  quality?: QualityLevel;
  shadows?: boolean;
}

export function CanvasWrapper({
  children,
  fallback,
  quality = "desktop",
  shadows = true,
}: CanvasWrapperProps) {
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl") || canvas.getContext("experimental-webgl");
    setWebglAvailable(!!gl);
  }, []);

  if (webglAvailable === false) {
    return fallback ?? (
      <div className="ce-webgl-fallback">
        <p>WebGL is not available on this device.</p>
        <p>Operation: Blackout requires a 3D-capable browser.</p>
      </div>
    );
  }

  const dprCap = quality === "mobile" ? 1 : quality === "medium" ? 1.5 : 2;

  return (
    <Canvas
      shadows={shadows}
      camera={{ position: [0, 1.6, 3.2], fov: 45, near: 0.1, far: 100 }}
      gl={{ powerPreference: "high-performance", antialias: true, preserveDrawingBuffer: false }}
      dpr={dprCap}
    >
      {children}
    </Canvas>
  );
}
