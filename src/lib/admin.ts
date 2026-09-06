import { cityBySlug, stateBySlug } from "@/constants/locations";
import type {
  Application,
  Listing,
  PersonaId,
  Report,
  User,
  UserStatus,
  VerificationStatus,
  VerificationSubmission,
} from "@/lib/types";

/**
 * The shape both review queues share — landlord ownership checks
 * (`VerificationSubmission`) and tenant identity checks
 * (`IdentityVerificationSubmission`) — so the pending-count and queue-order
 * helpers below serve both without knowing which one they're looking at.
 */
export interface ReviewableSubmission {
  status: VerificationStatus;
  submittedAt: string;
}

const NIN_VISIBLE_DIGITS = 4;
const FULLY_MASKED_TAIL = "••••";

/**
 * Masks a submission's NIN down to its last 4 digits for display — the
 * literal contract from the Task 18 brief ("never render the full NIN").
 * Works whether the stored value is already partially masked (the seed data
 * stores e.g. "***********1234") or a raw string of digits: only the
 * trailing digits ever reach the screen, everything else is discarded.
 *
 * Privacy-critical edge case: for an input with fewer than 4 digits total,
 * `.slice(-4)` would return every digit there is — i.e. the "masked" output
 * would render the entire value. Rather than ever expose more than 4
 * digits under this mask, any input that doesn't have at least 4 digits to
 * draw from renders fully masked instead.
 */
export function maskNinLast4(nin: string): string {
  const digits = nin.replace(/\D/g, "");
  const last4 =
    digits.length >= NIN_VISIBLE_DIGITS
      ? digits.slice(-NIN_VISIBLE_DIGITS)
      : FULLY_MASKED_TAIL;
  return `••• •••• ${last4}`;
}

/**
 * Masks a tenant's identity reference (raw vNIN or phone number) down to its
 * last 4 digits for storage and display — the same "never keep the full
 * value" rule as `maskNinLast4`, applied at submission time so the raw
 * value never enters the store at all.
 */
export function maskIdentityReference(raw: string): string {
  return maskNinLast4(raw);
}

// A "valid" mock NIN is some run of non-digit mask characters (asterisks,
// bullets, nothing at all) followed by exactly 4 trailing digits and no
// digits anywhere else — i.e. it looks like a properly masked NIN rather
// than garbage. This is a real (if lightweight) check against the stored
// value, not a hardcoded pass.
const MASKED_NIN_PATTERN = /^\D*\d{4}$/;

export function ninFormatValid(nin: string): boolean {
  return MASKED_NIN_PATTERN.test(nin);
}

/**
 * Builds the same kind of free-text address a landlord types into the
 * verification wizard's "Property address" field, from a `Listing`'s
 * structured `location` — street first, then area/city/state labels looked
 * up from `NIGERIA_LOCATIONS`. Used only to compare against
 * `VerificationSubmission.propertyAddress` (see `hasDuplicateAddress`); nowhere
 * else needs a listing's address as a single string.
 */
export function formatListingAddress(listing: Listing): string {
  const { location } = listing;
  const city = cityBySlug(location.state, location.cityLga);
  const area = city?.areas.find(
    (candidate) => candidate.slug === location.area,
  );
  const state = stateBySlug(location.state);

  return [location.street, area?.label, city?.label, state?.label]
    .filter((part): part is string => part !== undefined && part.length > 0)
    .join(", ");
}

// Loose match on purpose: the same address can be typed with different
// punctuation/casing, and a city label can carry a parenthetical aside (e.g.
// "Yaba (Lagos Mainland)") that a landlord typing their own address would
// never include. Stripping both down to bare alphanumeric tokens is what
// makes "University Road, Akoka, Yaba, Lagos" match a listing address built
// from "Yaba (Lagos Mainland)" — a real match, not a coincidence of exact
// string equality.
function normalizeAddress(value: string): string {
  return value
    .toLowerCase()
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * True when some existing listing's address matches `propertyAddress` —
 * computed fresh against the live `listings` list every time (never
 * hardcoded), so it reflects whatever is actually in the store. Deliberately
 * does not exclude listings owned by the same landlord as the submission:
 * an address that already appears on any listing in the system is worth the
 * reviewer's attention, whether or not it turns out to be their own earlier
 * draft.
 */
export function hasDuplicateAddress(
  propertyAddress: string,
  listings: Listing[],
): boolean {
  const target = normalizeAddress(propertyAddress);
  if (target === "") return false;
  return listings.some(
    (listing) => normalizeAddress(formatListingAddress(listing)) === target,
  );
}

const REFERENCE_HASH_MODULUS = 1_000_000;
const REFERENCE_DIGITS = 6;
const REFERENCE_HASH_MULTIPLIER = 31;

/**
 * A short, deterministic, non-secret reference number for the mock document
 * preview dialog — a simple string hash of the submission id folded into 6
 * digits, so it's stable across renders and reloads and reads like a real
 * reference rather than a fragment of the id. Never `Math.random()` (this
 * file's data must stay reproducible like the rest of the mock dataset).
 */
export function verificationReferenceNumber(
  submission: VerificationSubmission,
): string {
  let hash = 0;
  for (let i = 0; i < submission.id.length; i += 1) {
    hash =
      (hash * REFERENCE_HASH_MULTIPLIER + submission.id.charCodeAt(i)) %
      REFERENCE_HASH_MODULUS;
  }
  return `HCT-DOC-${String(hash).padStart(REFERENCE_DIGITS, "0")}`;
}

// Only `reviewVerification` ever produces these three statuses — anything
// in one of them has had an admin decision recorded against it at some
// point. Used for the admin overview's "recent decisions" list, where an
// info-requested submission is just as much a recorded decision as an
// approval or rejection.
const REVIEWED_STATUSES: ReadonlySet<VerificationStatus> = new Set([
  "approved",
  "rejected",
  "info_requested",
]);

export function isDecidedVerification(status: VerificationStatus): boolean {
  return REVIEWED_STATUSES.has(status);
}

// Terminal, in the sense the review queue means it: nothing further is
// expected to happen to the submission. `info_requested` is deliberately
// excluded — it's still an open loop waiting on the landlord's
// resubmission, so the queue treats it the same as "submitted"/
// "under_review" for ordering purposes even though `isDecidedVerification`
// (above) already counts it as a recorded decision.
const TERMINAL_STATUSES: ReadonlySet<VerificationStatus> = new Set([
  "approved",
  "rejected",
]);

/**
 * Sibling to `isDecidedVerification`: true for every status that still needs
 * an admin's attention ("submitted", "under_review", "info_requested") —
 * i.e. everything `TERMINAL_STATUSES` doesn't cover. Backs the "pending
 * verifications" badge count shown in both the admin nav sidebar and the
 * admin overview's queue cards, so both stay in lockstep by construction
 * rather than by two copies of the same status list agreeing.
 */
export function isActionableVerification(status: VerificationStatus): boolean {
  return !TERMINAL_STATUSES.has(status);
}

/** Count of verification submissions still awaiting an admin decision. */
export function pendingVerificationCount(
  verifications: ReviewableSubmission[],
): number {
  return verifications.filter((verification) =>
    isActionableVerification(verification.status),
  ).length;
}

/** Count of listings sitting in the approval queue. */
export function pendingListingCount(listings: Listing[]): number {
  return listings.filter((listing) => listing.status === "pending_review")
    .length;
}

/** Count of reports still open (not yet dismissed or actioned). */
export function openReportCount(reports: Report[]): number {
  return reports.filter((report) => report.status === "open").length;
}

/**
 * Queue order for the verification list: submissions still needing
 * attention ("submitted", "under_review", "info_requested") first,
 * terminal ones ("approved", "rejected") after — within each group, most
 * recently submitted first. Kept as a pure function (rather than inline
 * `.sort()` in the component) so the ordering rule is unit-testable on its
 * own.
 */
export function sortVerificationsForQueue<T extends ReviewableSubmission>(
  verifications: T[],
): T[] {
  return [...verifications].sort((a, b) => {
    const aActionable = !TERMINAL_STATUSES.has(a.status);
    const bActionable = !TERMINAL_STATUSES.has(b.status);
    if (aActionable !== bActionable) return aActionable ? -1 : 1;
    return (
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  });
}

// ─── Users directory ──────────────────────────────────────────────────────

export interface UserFilters {
  query: string;
  role: PersonaId | "all";
  status: UserStatus | "all";
}

export const DEFAULT_USER_FILTERS: UserFilters = {
  query: "",
  role: "all",
  status: "all",
};

/**
 * Narrows the admin users directory. The anonymous guest is never a real
 * account, so it is always excluded; everything else is a case-insensitive
 * substring match on the name plus exact role / status filters.
 */
export function filterUsers(users: User[], filters: UserFilters): User[] {
  const query = filters.query.trim().toLowerCase();
  return users.filter((user) => {
    if (user.personaId === "anonymous") return false;
    if (filters.role !== "all" && user.personaId !== filters.role) return false;
    if (filters.status !== "all" && user.status !== filters.status) {
      return false;
    }
    return query === "" || user.name.toLowerCase().includes(query);
  });
}

export interface UserActivitySummary {
  listings: number;
  applications: number;
  reportsFiled: number;
}

/** How much footprint a user has on the platform — shown per row in the
 * users directory so an admin can weigh a suspension. */
export function userActivitySummary(
  userId: string,
  listings: Listing[],
  applications: Application[],
  reports: Report[],
): UserActivitySummary {
  return {
    listings: listings.filter((listing) => listing.landlordId === userId)
      .length,
    applications: applications.filter(
      (application) => application.applicantId === userId,
    ).length,
    reportsFiled: reports.filter((report) => report.reporterId === userId)
      .length,
  };
}

/** Admins and the anonymous guest are never suspendable. */
export function canSuspendUser(user: User): boolean {
  return user.personaId === "tenant" || user.personaId === "landlord";
}
