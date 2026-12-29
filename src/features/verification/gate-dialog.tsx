"use client";

import {
  HourglassIcon,
  ProhibitIcon,
  ShieldCheckIcon,
  ShieldWarningIcon,
} from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/hooks/use-session";
import { isActionableVerification } from "@/lib/admin";
import { useHectaStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type GateVariant = "verify" | "pending" | "rejected" | "suspended";

interface GateCopy {
  icon: ReactNode;
  title: string;
  description: string;
  cta: "verify" | "retry" | "none";
}

export interface GateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

function gateVariant(
  isSuspended: boolean,
  identityCheck: ReturnType<typeof useSession>["identityCheck"],
): GateVariant {
  if (isSuspended) return "suspended";
  if (identityCheck === undefined) return "verify";
  if (identityCheck.status === "rejected") return "rejected";
  if (isActionableVerification(identityCheck.status)) return "pending";
  return "verify";
}

/**
 * The trust gate. Rendered alongside every `useGate()` call site — closed by
 * default, so mounting several on one page (e.g. one per search result card)
 * costs nothing until that card's own save action opens it. What it says
 * depends on where the active user is in the identity flow: never started,
 * waiting on admin review, rejected (with the reviewer's note), or suspended.
 */
export function GateDialog({ open, onOpenChange }: GateDialogProps) {
  const pathname = usePathname();
  const { user, isSuspended, identityCheck, isAnonymous } = useSession();
  const demo = useHectaStore((state) => state.demo);
  const variant = gateVariant(isSuspended, identityCheck);
  // Starts as the bare pathname (matches the server render) and picks up the
  // current query string in an effect once mounted in the browser — reading
  // `window.location` directly during render would make the client's first
  // pass disagree with the server-rendered markup for pages with query
  // params (e.g. a filtered /search).
  const [currentPath, setCurrentPath] = useState(pathname);

  useEffect(() => {
    setCurrentPath(`${window.location.pathname}${window.location.search}`);
  }, []);

  const verifyHref = `/verify?next=${encodeURIComponent(currentPath)}`;

  const COPY: Record<GateVariant, GateCopy> = {
    verify: {
      icon: (
        <ShieldCheckIcon weight="fill" className="size-7 text-primary-600" />
      ),
      title: "Verify once, apply anywhere",
      description:
        "Hecta keeps enquiries serious. Verify your identity in under a minute to apply, save homes, and message landlords — browsing stays free.",
      cta: "verify",
    },
    pending: {
      icon: (
        <HourglassIcon weight="fill" className="size-7 text-secondary-700" />
      ),
      title: "Your identity check is under review",
      description:
        "Thanks for verifying — our team reviews identity checks within 24 hours. You'll be able to apply, save homes, and message landlords as soon as it's approved.",
      cta: "none",
    },
    rejected: {
      icon: (
        <ShieldWarningIcon weight="fill" className="size-7 text-destructive" />
      ),
      title: "We couldn't verify your identity",
      description:
        identityCheck?.reviewNote ??
        "Your identity check was not approved. You can try again with clearer details.",
      cta: "retry",
    },
    suspended: {
      icon: <ProhibitIcon weight="fill" className="size-7 text-destructive" />,
      title: "This account is suspended",
      description:
        user.suspensionNote ??
        "Your account has been suspended by the Hecta team. You can still browse, but applying, saving, and messaging are paused.",
      cta: "none",
    },
  };
  const copy = isAnonymous
    ? {
        ...COPY.verify,
        title: "Sign in to continue",
        description:
          "Create a tenant account or sign in to verify your identity and contact landlords.",
      }
    : COPY[variant];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl sm:max-w-sm">
        <DialogHeader className="items-center gap-3 text-center">
          <div
            aria-hidden
            className={cn(
              "flex size-14 items-center justify-center rounded-full",
              variant === "verify" && "bg-primary-100",
              variant === "pending" && "bg-secondary-100",
              (variant === "rejected" || variant === "suspended") &&
                "bg-destructive/10",
            )}
          >
            {copy.icon}
          </div>
          <DialogTitle className="text-xl font-bold tracking-normal text-ink normal-case">
            {copy.title}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-ink">
            {copy.description}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="flex-col gap-2 sm:flex-col">
          {copy.cta !== "none" && (
            <Button
              asChild
              className="h-11 w-full rounded-full text-sm font-semibold tracking-normal normal-case"
            >
              <Link
                href={
                  isAnonymous
                    ? `/login?next=${encodeURIComponent(verifyHref)}`
                    : verifyHref
                }
              >
                {isAnonymous
                  ? "Sign in"
                  : copy.cta === "retry"
                    ? "Try again"
                    : "Verify my identity"}
              </Link>
            </Button>
          )}
          <Button
            type="button"
            variant={copy.cta === "none" ? "default" : "ghost"}
            onClick={() => onOpenChange(false)}
            className={cn(
              "h-11 w-full rounded-full text-sm font-semibold tracking-normal normal-case",
              copy.cta !== "none" && "text-muted-ink",
            )}
          >
            {copy.cta === "none" ? "Got it" : "Not now"}
          </Button>
        </DialogFooter>

        {demo && variant === "verify" && (
          <p className="text-center text-xs text-muted-ink">
            Demo tip: switching to the Tunde persona skips this.
          </p>
        )}
        {demo && variant === "pending" && (
          <p className="text-center text-xs text-muted-ink">
            Demo tip: switch to the Admin persona to approve it yourself.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
