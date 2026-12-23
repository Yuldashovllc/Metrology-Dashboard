import { Suspense, lazy } from "react";

// Kirmagan foydalanuvchi ko'radigan bosh sahifa (landing): "Toza" uslubining kirish sahifasi.
const TozaKirish = lazy(() => import("@/uslublar/toza/kirish"));

export default function KirishSahifasi() {
  return (
    <Suspense fallback={<div className="min-h-screen" />}>
      <TozaKirish />
    </Suspense>
  );
}
