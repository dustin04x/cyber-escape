"use client";

import { useEffect, useState } from "react";
import { PrototypeScene } from "../../../features/cyber-escape/components/3d/prototype-scene";

export default function PrototypePage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) {
    return <p>Loading 3D environment…</p>;
  }
  return <PrototypeScene />;
}
