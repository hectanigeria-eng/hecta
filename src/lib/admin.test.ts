import { describe, expect, it } from "vitest";
import {
  canSuspendUser,
  DEFAULT_USER_FILTERS,
  filterUsers,
  formatListingAddress,
  hasDuplicateAddress,
  isActionableVerification,
  maskNinLast4,
  ninFormatValid,
  openReportCount,
  pendingListingCount,
  pendingVerificationCount,
  sortVerificationsForQueue,
  userActivitySummary,
  verificationReferenceNumber,
} from "@/lib/admin";
import type {
  Listing,
  Report,
  User,
  VerificationStatus,
  VerificationSubmission,
} from "@/lib/types";

function makeListing(overrides: Partial<Listing> = {}): Listing {
  return {
    id: "listing-1",
    landlordId: "user-amaka",
    intent: "rent",
    title: "Bright 2-Bed Flat off Admiralty Way",
    price: 3_500_000,
    pricePeriod: "per_annum",
    otherCharges: [],
    location: {
      state: "lagos",
      cityLga: "eti-osa",
      area: "lekki-phase-1",
      street: "Admiralty Way",
      geoPoint: { lat: 6.43, lng: 3.47 },
    },
    propertyType: "apartment",
    bedrooms: 2,
    bathrooms: 2,
    toilets: 2,
    serviced: "none",
    furnishing: "unfurnished",
    petsAllowed: false,
    moveInDate: "2026-08-01",
    leaseType: "long_term",
    powerSupply: "PHCN",
    waterSupply: "Borehole",
    amenities: [],
    description: "",
    images: [],
    status: "active",
    verifiedProperty: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    lastConfirmedAvailableAt: "2026-01-01T00:00:00.000Z",
    reconfirmDueAt: "2026-02-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeReport(overrides: Partial<Report> = {}): Report {
  return {
    id: "report-1",
    targetListingId: "listing-1",
    reporterId: "user-tunde",
    category: "scam_listing",
    reason: "Suspicious",
    status: "open",
    createdAt: "2026-07-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeVerification(
  overrides: Partial<VerificationSubmission> = {},
): VerificationSubmission {
  return {
    id: "verification-2",
    landlordId: "user-emeka",
    landlordName: "Emeka Nwachukwu",
    nin: "***********5678",
    propertyAddress: "University Road, Akoka, Yaba, Lagos",
    ownershipDocType: "family_resolution",
    legitimacyDoc: "none",
    status: "submitted",
    submittedAt: "2026-07-26T00:00:00.000Z",
    ...overrides,
  };
}

describe("maskNinLast4", () => {
  it("keeps only the last 4 digits, regardless of existing mask characters", () => {
    expect(maskNinLast4("***********1234")).toBe("••• •••• 1234");
  });

  it("strips digits out of raw unmasked input too", () => {
    expect(maskNinLast4("12345678901")).toBe("••• •••• 8901");
  });

  it("fully masks rather than exposing every digit of a value shorter than 4 digits", () => {
    expect(maskNinLast4("12")).toBe("••• •••• ••••");
  });

  it("fully masks an empty string rather than showing an empty tail", () => {
    expect(maskNinLast4("")).toBe("••• •••• ••••");
  });

  it("shows the digits in full when there are exactly 4", () => {
    expect(maskNinLast4("5678")).toBe("••• •••• 5678");
  });
});

describe("ninFormatValid", () => {
  it("accepts a masked NIN with exactly 4 trailing digits", () => {
    expect(ninFormatValid("***********1234")).toBe(true);
  });

  it("rejects a value with digits before the trailing group", () => {
    expect(ninFormatValid("12345678901")).toBe(false);
  });

  it("rejects a value with fewer than 4 trailing digits", () => {
    expect(ninFormatValid("***123")).toBe(false);
  });
});

describe("formatListingAddress", () => {
  it("joins street, area, city, and state labels", () => {
    expect(formatListingAddress(makeListing())).toBe(
      "Admiralty Way, Lekki Phase 1, Eti-Osa, Lagos",
    );
  });

  it("omits the street when the listing has none", () => {
    const listing = makeListing({
      location: {
        state: "lagos",
        cityLga: "eti-osa",
        area: "lekki-phase-1",
        geoPoint: { lat: 6.43, lng: 3.47 },
      },
    });
    expect(formatListingAddress(listing)).toBe("Lekki Phase 1, Eti-Osa, Lagos");
  });
});

describe("hasDuplicateAddress", () => {
  it("flags a real match against an existing listing's address", () => {
    const listing = makeListing({
      id: "listing-31",
      landlordId: "user-emeka",
      location: {
        state: "lagos",
        cityLga: "yaba",
        area: "akoka",
        street: "University Road",
        geoPoint: { lat: 6.51, lng: 3.38 },
      },
    });
    expect(
      hasDuplicateAddress("University Road, Akoka, Yaba, Lagos", [listing]),
    ).toBe(true);
  });

  it("matches through case and punctuation differences", () => {
    const listing = makeListing({
      location: {
        state: "lagos",
        cityLga: "eti-osa",
        area: "lekki-phase-1",
        street: "admiralty way",
        geoPoint: { lat: 6.43, lng: 3.47 },
      },
    });
    expect(
      hasDuplicateAddress("ADMIRALTY WAY, Lekki Phase 1, Eti-Osa, Lagos.", [
        listing,
      ]),
    ).toBe(true);
  });

  it("returns false when no listing shares the address", () => {
    const listing = makeListing();
    expect(
      hasDuplicateAddress("10th Avenue, Gwarinpa, AMAC, Abuja", [listing]),
    ).toBe(false);
  });

  it("returns false for an empty address rather than matching everything", () => {
    expect(hasDuplicateAddress("", [makeListing()])).toBe(false);
  });
});

describe("verificationReferenceNumber", () => {
  it("is deterministic for the same submission id", () => {
    const submission = makeVerification({ id: "verification-2" });
    expect(verificationReferenceNumber(submission)).toBe(
      verificationReferenceNumber(submission),
    );
  });

  it("differs between two different submission ids", () => {
    const a = verificationReferenceNumber(
      makeVerification({ id: "verification-2" }),
    );
    const b = verificationReferenceNumber(
      makeVerification({ id: "verification-3" }),
    );
    expect(a).not.toBe(b);
  });
});

describe("isActionableVerification", () => {
  const cases: [VerificationStatus, boolean][] = [
    ["submitted", true],
    ["under_review", true],
    ["info_requested", true],
    ["approved", false],
    ["rejected", false],
  ];

  it.each(cases)("returns %s => %s", (status, expected) => {
    expect(isActionableVerification(status)).toBe(expected);
  });
});

describe("pendingVerificationCount", () => {
  it("counts only actionable submissions, not decided ones", () => {
    const verifications = [
      makeVerification({ id: "v1", status: "submitted" }),
      makeVerification({ id: "v2", status: "under_review" }),
      makeVerification({ id: "v3", status: "info_requested" }),
      makeVerification({ id: "v4", status: "approved" }),
      makeVerification({ id: "v5", status: "rejected" }),
    ];
    expect(pendingVerificationCount(verifications)).toBe(3);
  });
});

describe("pendingListingCount", () => {
  it("counts only listings in pending_review", () => {
    const listings = [
      makeListing({ id: "l1", status: "pending_review" }),
      makeListing({ id: "l2", status: "active" }),
      makeListing({ id: "l3", status: "pending_review" }),
    ];
    expect(pendingListingCount(listings)).toBe(2);
  });
});

describe("openReportCount", () => {
  it("counts only reports with status open", () => {
    const reports = [
      makeReport({ id: "r1", status: "open" }),
      makeReport({ id: "r2", status: "dismissed" }),
      makeReport({ id: "r3", status: "actioned" }),
      makeReport({ id: "r4", status: "open" }),
    ];
    expect(openReportCount(reports)).toBe(2);
  });
});

describe("sortVerificationsForQueue", () => {
  it("puts actionable submissions before decided ones", () => {
    const approved = makeVerification({
      id: "v-approved",
      status: "approved",
      submittedAt: "2026-07-28T00:00:00.000Z",
    });
    const submitted = makeVerification({
      id: "v-submitted",
      status: "submitted",
      submittedAt: "2026-07-20T00:00:00.000Z",
    });
    const infoRequested = makeVerification({
      id: "v-info",
      status: "info_requested",
      submittedAt: "2026-07-10T00:00:00.000Z",
    });

    const sorted = sortVerificationsForQueue([
      approved,
      submitted,
      infoRequested,
    ]);

    expect(sorted.map((v) => v.id)).toEqual([
      "v-submitted",
      "v-info",
      "v-approved",
    ]);
  });

  it("orders ties within a group by most recently submitted first", () => {
    const older = makeVerification({
      id: "v-older",
      status: "submitted",
      submittedAt: "2026-07-01T00:00:00.000Z",
    });
    const newer = makeVerification({
      id: "v-newer",
      status: "submitted",
      submittedAt: "2026-07-20T00:00:00.000Z",
    });

    expect(sortVerificationsForQueue([older, newer]).map((v) => v.id)).toEqual([
      "v-newer",
      "v-older",
    ]);
  });
});

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-x",
    personaId: "tenant",
    name: "Test User",
    identityVerified: true,
    landlordVerified: false,
    status: "active",
    ...overrides,
  };
}

describe("filterUsers", () => {
  const users = [
    makeUser({ id: "anonymous", personaId: "anonymous", name: "Guest" }),
    makeUser({ id: "u1", name: "Tunde Bakare" }),
    makeUser({
      id: "u2",
      personaId: "landlord",
      name: "Amaka Obi",
      status: "suspended",
    }),
    makeUser({ id: "u3", personaId: "admin", name: "Hecta Admin" }),
  ];

  it("always drops the anonymous guest", () => {
    expect(
      filterUsers(users, DEFAULT_USER_FILTERS).map((user) => user.id),
    ).toEqual(["u1", "u2", "u3"]);
  });

  it("matches the query against the name, case-insensitively", () => {
    expect(
      filterUsers(users, { ...DEFAULT_USER_FILTERS, query: "amaka" }).map(
        (user) => user.id,
      ),
    ).toEqual(["u2"]);
  });

  it("filters by role and status", () => {
    expect(
      filterUsers(users, { ...DEFAULT_USER_FILTERS, role: "landlord" }).map(
        (user) => user.id,
      ),
    ).toEqual(["u2"]);
    expect(
      filterUsers(users, { ...DEFAULT_USER_FILTERS, status: "active" }).map(
        (user) => user.id,
      ),
    ).toEqual(["u1", "u3"]);
  });
});

describe("userActivitySummary", () => {
  it("counts listings owned, applications made and reports filed", () => {
    const listings = [
      makeListing({ id: "l1", landlordId: "u2" }),
      makeListing({ id: "l2", landlordId: "u2" }),
      makeListing({ id: "l3", landlordId: "other" }),
    ];
    const applications = [
      {
        id: "a1",
        listingId: "l1",
        applicantId: "u1",
        message: "",
        intentProfile: {
          timeline: "immediate" as const,
          paymentPlan: "full" as const,
        },
        status: "submitted" as const,
        createdAt: "2026-01-01T00:00:00.000Z",
      },
    ];
    const reports = [
      makeReport({ id: "r1", reporterId: "u1" }),
      makeReport({ id: "r2", reporterId: "u1" }),
    ];
    expect(userActivitySummary("u2", listings, applications, reports)).toEqual({
      listings: 2,
      applications: 0,
      reportsFiled: 0,
    });
    expect(userActivitySummary("u1", listings, applications, reports)).toEqual({
      listings: 0,
      applications: 1,
      reportsFiled: 2,
    });
  });
});

describe("canSuspendUser", () => {
  it("allows tenants and landlords but never admins or the guest", () => {
    expect(canSuspendUser(makeUser({ personaId: "tenant" }))).toBe(true);
    expect(canSuspendUser(makeUser({ personaId: "landlord" }))).toBe(true);
    expect(canSuspendUser(makeUser({ personaId: "admin" }))).toBe(false);
    expect(canSuspendUser(makeUser({ personaId: "anonymous" }))).toBe(false);
  });
});

describe("pendingVerificationCount with identity submissions", () => {
  it("counts any reviewable submission shape", () => {
    expect(
      pendingVerificationCount([
        { status: "submitted", submittedAt: "2026-01-01T00:00:00.000Z" },
        { status: "approved", submittedAt: "2026-01-01T00:00:00.000Z" },
        { status: "info_requested", submittedAt: "2026-01-01T00:00:00.000Z" },
      ]),
    ).toBe(2);
  });
});
