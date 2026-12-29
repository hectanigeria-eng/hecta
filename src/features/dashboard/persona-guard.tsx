"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSession } from "@/hooks/use-session";
import { useHectaStore } from "@/lib/store";
import type { PersonaId } from "@/lib/types";

// The one demo user seeded for each switchable persona (see
// src/lib/mock/users.ts / persona-switcher.tsx) — the account `switchPersona`
// jumps to when the guard's button is pressed.
const DEMO_USER_BY_PERSONA: Record<PersonaId, string> = {
  anonymous: "anonymous",
  tenant: "user-tunde",
  landlord: "user-amaka",
  admin: "user-admin",
};

const PERSONA_LABEL: Record<PersonaId, string> = {
  anonymous: "guest",
  tenant: "tenant",
  landlord: "landlord",
  admin: "admin",
};

interface PersonaGuardProps {
  persona: PersonaId;
  children: ReactNode;
}

// Wait for the server session before choosing a role-specific view.
export function PersonaGuard({ persona, children }: PersonaGuardProps) {
  const pathname = usePathname();
  const hydrated = useHydrated();
  const { user } = useSession();
  const demo = useHectaStore((state) => state.demo);
  const switchPersona = useHectaStore((state) => state.switchPersona);

  if (!hydrated) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-deep-2 px-4">
        <Skeleton className="h-48 w-full max-w-sm rounded-3xl" aria-hidden />
      </div>
    );
  }

  if (user.personaId === persona) {
    return <>{children}</>;
  }

  const label = PERSONA_LABEL[persona];
  const login = `/login?next=${encodeURIComponent(pathname)}`;
  const guest = user.personaId === "anonymous";

  return (
    <div className="flex min-h-dvh items-center justify-center bg-deep-2 px-4">
      <Card size="sm" className="w-full max-w-sm rounded-3xl text-center">
        <CardContent className="flex flex-col items-center gap-4">
          <h1 className="font-heading text-xl font-bold text-ink">
            {guest || demo ? "Sign in to continue" : "This page is restricted"}
          </h1>
          <p className="text-sm text-muted-ink">
            You need a {label} account to view this page.
          </p>
          <Button
            asChild
            className="h-11 w-full rounded-full text-sm font-semibold tracking-normal normal-case"
          >
            <Link href={guest || demo ? login : "/profile"}>
              {guest || demo ? "Sign in" : "Back to profile"}
            </Link>
          </Button>
          {demo && (
            <Button
              variant="outline"
              onClick={() => switchPersona(DEMO_USER_BY_PERSONA[persona])}
              className="h-11 w-full rounded-full text-sm font-semibold tracking-normal normal-case"
            >
              Use demo {label}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
