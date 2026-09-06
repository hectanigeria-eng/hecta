"use client";

import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IdentityVerificationQueue } from "@/features/admin/identity-verification-queue";
import { VerificationQueue } from "@/features/admin/verification-queue";
import { useHydrated } from "@/hooks/use-hydrated";
import { pendingVerificationCount } from "@/lib/admin";
import { useHectaStore } from "@/lib/store";

const TAB_TRIGGER_CLASS =
  "h-11 gap-2 rounded-full px-5 text-sm font-semibold tracking-normal normal-case data-active:bg-primary-500 data-active:text-primary-foreground";

/**
 * Splits the admin verification console into the two sides of the trust
 * layer — landlord ownership checks (Trust Layer 1) and tenant / buyer
 * identity checks (Trust Layer 2) — each with its own pending count, so an
 * admin can see at a glance which side needs attention.
 */
export function VerificationsTabs() {
  const hydrated = useHydrated();
  const verifications = useHectaStore((state) => state.verifications);
  const identityVerifications = useHectaStore(
    (state) => state.identityVerifications,
  );

  const landlordPending = hydrated
    ? pendingVerificationCount(verifications)
    : 0;
  const tenantPending = hydrated
    ? pendingVerificationCount(identityVerifications)
    : 0;

  return (
    <Tabs defaultValue="landlords" className="flex flex-col gap-6">
      <TabsList
        aria-label="Verification type"
        className="h-11 w-fit rounded-full border border-border bg-card p-0"
      >
        <TabsTrigger value="landlords" className={TAB_TRIGGER_CLASS}>
          Landlords
          <PendingBadge count={landlordPending} />
        </TabsTrigger>
        <TabsTrigger value="tenants" className={TAB_TRIGGER_CLASS}>
          Tenants
          <PendingBadge count={tenantPending} />
        </TabsTrigger>
      </TabsList>
      <TabsContent value="landlords">
        <VerificationQueue />
      </TabsContent>
      <TabsContent value="tenants">
        <IdentityVerificationQueue />
      </TabsContent>
    </Tabs>
  );
}

function PendingBadge({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <Badge
      aria-label={`${count} pending`}
      className="rounded-full bg-secondary-100 px-2 py-0.5 text-xs font-semibold tracking-normal text-secondary-900 normal-case"
    >
      {count}
    </Badge>
  );
}
