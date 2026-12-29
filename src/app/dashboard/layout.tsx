"use client";

import {
  ChatCircleIcon,
  HouseLineIcon,
  PaperPlaneTiltIcon,
  SealCheckIcon,
  SquaresFourIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { DashboardNavItem } from "@/components/layout/dashboard-sidebar";
import { DashboardSidebar } from "@/components/layout/dashboard-sidebar";
import { MarketplaceSession } from "@/features/session/marketplace-session";
import { Toaster } from "@/components/ui/sonner";
import { PersonaGuard } from "@/features/dashboard/persona-guard";
import { useSession } from "@/hooks/use-session";
import { landlordAwaitingReplyCount } from "@/lib/marketplace";
import { useHectaStore } from "@/lib/store";

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const listings = useHectaStore((state) => state.listings);
  const applications = useHectaStore((state) => state.applications);

  const awaitingReplyCount = landlordAwaitingReplyCount(
    listings,
    applications,
    user.id,
  );

  const items: DashboardNavItem[] = [
    {
      href: "/dashboard",
      label: "Overview",
      icon: <SquaresFourIcon className="size-5" />,
    },
    {
      href: "/dashboard/listings",
      label: "My listings",
      icon: <HouseLineIcon className="size-5" />,
    },
    {
      href: "/dashboard/applications",
      label: "Applications",
      icon: <PaperPlaneTiltIcon className="size-5" />,
      badge: awaitingReplyCount,
    },
    {
      href: "/dashboard/messages",
      label: "Messages",
      icon: <ChatCircleIcon className="size-5" />,
    },
    {
      href: "/dashboard/verification",
      label: "Verification",
      icon: <SealCheckIcon className="size-5" />,
    },
  ];

  return (
    <MarketplaceSession>
    <>
      <PersonaGuard persona="landlord">
        <DashboardSidebar title="Hecta · Landlord" items={items}>
          {children}
        </DashboardSidebar>
      </PersonaGuard>
      <Toaster />
    </>
    </MarketplaceSession>
  );
}
