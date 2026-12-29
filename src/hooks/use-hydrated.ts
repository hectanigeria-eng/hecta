"use client";

import { useHectaStore } from "@/lib/store";

export function useHydrated(): boolean {
  return useHectaStore(state => state._hasHydrated);
}
