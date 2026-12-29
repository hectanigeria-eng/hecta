"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useHectaStore } from "@/lib/store";

// One loader per layout, shared by every component that needs the session.
export function MarketplaceSession({ children }: { children: ReactNode }) {
  const load = useHectaStore(state => state.syncWithBackend);
  const error = useHectaStore(state => state.loadError);
  const pathname = usePathname();

  useEffect(() => {
    void load();
    function refresh() {
      if (document.visibilityState === "visible") void load();
    }
    window.addEventListener("focus", refresh);
    const timer = pathname.endsWith("/messages") ? window.setInterval(refresh, 20000) : undefined;
    return () => {
      window.removeEventListener("focus", refresh);
      window.clearInterval(timer);
    };
  }, [load, pathname]);

  if (error) {
    return (
      <main role="alert" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-xl font-semibold">We couldn’t load Hecta</h1>
        <p>{error}</p>
        <Button onClick={() => void load()}>Try again</Button>
      </main>
    );
  }
  return children;
}
