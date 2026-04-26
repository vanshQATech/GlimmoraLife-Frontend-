"use client";

// No-op now — applications are seeded server-side in app/lib/db.ts.
// Claims + other stores still seed from client (seedData.ts).
import { useEffect } from "react";
import { seedIfEmpty } from "@/app/lib/seedData";

export default function SeedBootstrap() {
  useEffect(() => {
    seedIfEmpty();
  }, []);
  return null;
}
