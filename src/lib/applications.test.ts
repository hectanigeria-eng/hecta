import { describe, expect, it } from "vitest";
import {
  DEFAULT_APPLICATION_FILTERS,
  filterApplications,
  hasActiveApplicationFilters,
  sortApplications,
} from "@/lib/applications";
import type { Application, User } from "@/lib/types";

function makeUser(id: string, name: string): User {
  return {
    id,
    personaId: "tenant",
    name,
    identityVerified: true,
    landlordVerified: false,
    status: "active",
  };
}

function makeApplication(overrides: Partial<Application>): Application {
  return {
    id: "app",
    listingId: "listing-1",
    applicantId: "u-tunde",
    message: "Hello",
    intentProfile: { timeline: "within_1_month", paymentPlan: "full" },
    status: "submitted",
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

const users = [
  makeUser("u-tunde", "Tunde Bakare"),
  makeUser("u-fatima", "Fatima Suleiman"),
  makeUser("u-chidi", "Chidi Eze"),
];

const tunde = makeApplication({
  id: "a-tunde",
  applicantId: "u-tunde",
  message: "Ready to move this week.",
  intentProfile: { timeline: "immediate", paymentPlan: "full" },
  status: "viewed",
  createdAt: "2026-01-03T00:00:00Z",
});
const fatima = makeApplication({
  id: "a-fatima",
  applicantId: "u-fatima",
  message: "Still exploring options in Lekki.",
  intentProfile: { timeline: "exploring", paymentPlan: "instalments" },
  status: "submitted",
  createdAt: "2026-01-05T00:00:00Z",
});
const chidi = makeApplication({
  id: "a-chidi",
  applicantId: "u-chidi",
  message: "Family of four, mortgage pre-approved.",
  intentProfile: { timeline: "within_1_month", paymentPlan: "mortgage" },
  status: "accepted",
  createdAt: "2026-01-02T00:00:00Z",
});
const all = [tunde, fatima, chidi];

describe("filterApplications", () => {
  it("returns everything for the default filters", () => {
    expect(filterApplications(all, DEFAULT_APPLICATION_FILTERS, users)).toEqual(
      all,
    );
  });

  it("matches the query against applicant name, case-insensitively", () => {
    const result = filterApplications(
      all,
      { ...DEFAULT_APPLICATION_FILTERS, query: "fatima" },
      users,
    );
    expect(result.map((a) => a.id)).toEqual(["a-fatima"]);
  });

  it("matches the query against the application message", () => {
    const result = filterApplications(
      all,
      { ...DEFAULT_APPLICATION_FILTERS, query: "MORTGAGE pre" },
      users,
    );
    expect(result.map((a) => a.id)).toEqual(["a-chidi"]);
  });

  it("ignores surrounding whitespace in the query", () => {
    const result = filterApplications(
      all,
      { ...DEFAULT_APPLICATION_FILTERS, query: "  tunde  " },
      users,
    );
    expect(result.map((a) => a.id)).toEqual(["a-tunde"]);
  });

  it("filters by status, timeline and payment plan together", () => {
    const result = filterApplications(
      all,
      {
        query: "",
        status: "submitted",
        timeline: "exploring",
        paymentPlan: "instalments",
      },
      users,
    );
    expect(result.map((a) => a.id)).toEqual(["a-fatima"]);

    const none = filterApplications(
      all,
      {
        query: "",
        status: "submitted",
        timeline: "immediate",
        paymentPlan: "all",
      },
      users,
    );
    expect(none).toEqual([]);
  });
});

describe("sortApplications", () => {
  it("sorts by qualification score, strongest first, by default", () => {
    expect(
      sortApplications(all, "qualification", users).map((a) => a.id),
    ).toEqual(["a-tunde", "a-chidi", "a-fatima"]);
  });

  it("sorts newest and oldest by createdAt", () => {
    expect(sortApplications(all, "newest", users).map((a) => a.id)).toEqual([
      "a-fatima",
      "a-tunde",
      "a-chidi",
    ]);
    expect(sortApplications(all, "oldest", users).map((a) => a.id)).toEqual([
      "a-chidi",
      "a-tunde",
      "a-fatima",
    ]);
  });

  it("sorts by applicant name A–Z", () => {
    expect(sortApplications(all, "name", users).map((a) => a.id)).toEqual([
      "a-chidi",
      "a-fatima",
      "a-tunde",
    ]);
  });

  it("does not mutate the input", () => {
    const input = [...all];
    sortApplications(input, "name", users);
    expect(input).toEqual(all);
  });
});

describe("hasActiveApplicationFilters", () => {
  it("is false for the defaults and true once anything is narrowed", () => {
    expect(hasActiveApplicationFilters(DEFAULT_APPLICATION_FILTERS)).toBe(
      false,
    );
    expect(
      hasActiveApplicationFilters({
        ...DEFAULT_APPLICATION_FILTERS,
        query: "x",
      }),
    ).toBe(true);
    expect(
      hasActiveApplicationFilters({
        ...DEFAULT_APPLICATION_FILTERS,
        status: "accepted",
      }),
    ).toBe(true);
  });
});
