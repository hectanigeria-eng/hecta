import { locationLabel } from "@/constants/locations";
import type { Intent, Listing, ListingStatus } from "@/lib/types";

/**
 * Landlord "My listings" controls. Every "all" is the un-narrowed default so
 * the toolbar can round-trip a filter straight into a pill select.
 */
export interface LandlordListingFilters {
  query: string;
  status: ListingStatus | "all";
  intent: Intent | "all";
}

export type LandlordListingSort =
  | "newest"
  | "oldest"
  | "price_desc"
  | "price_asc"
  | "title";

export const DEFAULT_LANDLORD_LISTING_FILTERS: LandlordListingFilters = {
  query: "",
  status: "all",
  intent: "all",
};

export function hasActiveLandlordListingFilters(
  filters: LandlordListingFilters,
): boolean {
  return (
    filters.query.trim() !== "" ||
    filters.status !== "all" ||
    filters.intent !== "all"
  );
}

/**
 * Narrows a landlord's own listings. The free-text query matches the title,
 * the street, and the human-readable area / city / state labels — the
 * words a landlord actually remembers a property by.
 */
export function filterLandlordListings(
  listings: Listing[],
  filters: LandlordListingFilters,
): Listing[] {
  const query = filters.query.trim().toLowerCase();
  return listings.filter((listing) => {
    if (filters.status !== "all" && listing.status !== filters.status) {
      return false;
    }
    if (filters.intent !== "all" && listing.intent !== filters.intent) {
      return false;
    }
    if (query === "") return true;
    const { location } = listing;
    const haystack = [
      listing.title,
      location.street ?? "",
      locationLabel(location.state, location.cityLga, location.area),
      // Raw slugs as a fallback so an area the label lookup can't resolve
      // is still searchable by name.
      location.area.replace(/-/g, " "),
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
}

/** Orders a landlord's listings. Returns a new array. */
export function sortLandlordListings(
  listings: Listing[],
  sort: LandlordListingSort,
): Listing[] {
  const sorted = [...listings];
  switch (sort) {
    case "newest":
      return sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case "oldest":
      return sorted.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    case "price_desc":
      return sorted.sort((a, b) => b.price - a.price);
    case "price_asc":
      return sorted.sort((a, b) => a.price - b.price);
    case "title":
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
  }
}
