import { qualificationScore } from "@/lib/marketplace";
import type {
  Application,
  ApplicationStatus,
  PaymentPlan,
  Timeline,
  User,
} from "@/lib/types";

/**
 * Landlord inbox controls. Every "all" is the un-narrowed default so the
 * toolbar can round-trip a filter straight into a `<Select>` value.
 */
export interface ApplicationFilters {
  query: string;
  status: ApplicationStatus | "all";
  timeline: Timeline | "all";
  paymentPlan: PaymentPlan | "all";
}

export type ApplicationSort = "qualification" | "newest" | "oldest" | "name";

export const DEFAULT_APPLICATION_FILTERS: ApplicationFilters = {
  query: "",
  status: "all",
  timeline: "all",
  paymentPlan: "all",
};

function applicantName(applicantId: string, users: User[]): string {
  return users.find((user) => user.id === applicantId)?.name ?? "";
}

export function hasActiveApplicationFilters(
  filters: ApplicationFilters,
): boolean {
  return (
    filters.query.trim() !== "" ||
    filters.status !== "all" ||
    filters.timeline !== "all" ||
    filters.paymentPlan !== "all"
  );
}

/**
 * Narrows a landlord's applications. The free-text query matches the
 * applicant's name or their message (case-insensitive substring); the three
 * select filters are exact matches on the application / intent profile.
 */
export function filterApplications(
  applications: Application[],
  filters: ApplicationFilters,
  users: User[],
): Application[] {
  const query = filters.query.trim().toLowerCase();
  return applications.filter((application) => {
    if (filters.status !== "all" && application.status !== filters.status) {
      return false;
    }
    if (
      filters.timeline !== "all" &&
      application.intentProfile.timeline !== filters.timeline
    ) {
      return false;
    }
    if (
      filters.paymentPlan !== "all" &&
      application.intentProfile.paymentPlan !== filters.paymentPlan
    ) {
      return false;
    }
    if (query === "") return true;
    const haystack = `${applicantName(application.applicantId, users)} ${
      application.message
    }`.toLowerCase();
    return haystack.includes(query);
  });
}

/**
 * Orders a landlord's applications. "qualification" is the inbox default
 * (strongest applicant first — the screen's core promise); the others are
 * plain chronological / alphabetical orderings. Returns a new array.
 */
export function sortApplications(
  applications: Application[],
  sort: ApplicationSort,
  users: User[],
): Application[] {
  const sorted = [...applications];
  switch (sort) {
    case "qualification":
      return sorted.sort(
        (a, b) =>
          qualificationScore(b.intentProfile) -
          qualificationScore(a.intentProfile),
      );
    case "newest":
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "oldest":
      return sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    case "name":
      return sorted.sort((a, b) =>
        applicantName(a.applicantId, users).localeCompare(
          applicantName(b.applicantId, users),
        ),
      );
  }
}
