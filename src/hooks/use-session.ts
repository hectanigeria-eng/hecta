"use client";

import { useHectaStore } from "@/lib/store";
import type { User, VerificationStatus } from "@/lib/types";

export interface Session {
  user: User;
  isAnonymous: boolean;
  isIdentityVerified: boolean;
  isLandlordVerified: boolean;
  isSuspended: boolean;
  /**
   * Status of the active user's most recent identity check, if they have
   * ever submitted one — lets the trust gate say "under review" or "rejected"
   * instead of asking an already-submitted user to verify again.
   */
  identityCheck:
    | { status: VerificationStatus; reviewNote?: string }
    | undefined;
}

// Defensive fallback for the (should-never-happen) case where activeUserId
// points at a user id no longer present in state. Mirrors the seeded
// anonymous user in src/lib/mock/users.ts.
const FALLBACK_ANONYMOUS_USER: User = {
  id: "anonymous",
  personaId: "anonymous",
  name: "Guest",
  identityVerified: false,
  landlordVerified: false,
  status: "active",
};

export function useSession(): Session {
  const activeUserId = useHectaStore((state) => state.activeUserId);
  const users = useHectaStore((state) => state.users);
  const identityVerifications = useHectaStore(
    (state) => state.identityVerifications,
  );
  const user =
    users.find((candidate) => candidate.id === activeUserId) ??
    FALLBACK_ANONYMOUS_USER;

  // `submitIdentityVerification` keeps at most one undecided record per user
  // and appends newest-last, so the last match is the live one.
  const latestCheck = identityVerifications.findLast(
    (submission) => submission.userId === user.id,
  );

  return {
    user,
    isAnonymous: user.personaId === "anonymous",
    isIdentityVerified: user.identityVerified,
    isLandlordVerified: user.landlordVerified,
    isSuspended: user.status === "suspended",
    identityCheck:
      latestCheck === undefined
        ? undefined
        : { status: latestCheck.status, reviewNote: latestCheck.reviewNote },
  };
}
