import type { VerificationStatus } from "@/lib/types";

/**
 * Chip styling for a review status, shared by the landlord and tenant
 * verification queues so both sides read identically to an admin.
 */
export const VERIFICATION_STATUS_CHIP: Record<
  VerificationStatus,
  { label: string; className: string }
> = {
  submitted: {
    label: "Submitted",
    className: "bg-secondary-100 text-secondary-900",
  },
  under_review: {
    label: "Under review",
    className: "bg-secondary-100 text-secondary-900",
  },
  approved: {
    label: "Approved",
    className: "bg-primary-100 text-primary-800",
  },
  rejected: {
    label: "Rejected",
    className: "bg-destructive/10 text-destructive",
  },
  info_requested: {
    label: "Info requested",
    className: "bg-secondary-50 text-secondary-700 ring-1 ring-secondary-200",
  },
};
