import { describe, expect, it } from "vitest";
import {
  DEFAULT_LANDLORD_LISTING_FILTERS,
  filterLandlordListings,
  hasActiveLandlordListingFilters,
  sortLandlordListings,
} from "@/lib/landlord-listings";
import type { Listing } from "@/lib/types";

function makeListing(overrides: Partial<Listing>): Listing {
  return {
    id: "l",
    landlordId: "amaka",
    intent: "rent",
    title: "Bright 2-Bed Flat",
    price: 1_000_000,
    pricePeriod: "per_annum",
    otherCharges: [],
    location: {
      state: "lagos",
      cityLga: "eti-osa",
      area: "lekki-phase-1",
      street: "Admiralty Way",
      geoPoint: { lat: 6.4, lng: 3.4 },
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

const lekki = makeListing({
  id: "lekki",
  title: "Bright 2-Bed Flat off Admiralty Way",
  price: 3_500_000,
  status: "active",
  createdAt: "2026-01-03T00:00:00.000Z",
});
const ikate = makeListing({
  id: "ikate",
  title: "Serviced 3-Bed with Pool, Ikate",
  price: 6_000_000,
  status: "pending_review",
  location: {
    state: "lagos",
    cityLga: "eti-osa",
    area: "ikate",
    geoPoint: { lat: 6.4, lng: 3.5 },
  },
  createdAt: "2026-01-05T00:00:00.000Z",
});
const abuja = makeListing({
  id: "abuja",
  title: "Detached Duplex, Gwarinpa",
  intent: "buy",
  price: 90_000_000,
  pricePeriod: "outright",
  status: "let",
  location: {
    state: "fct-abuja",
    cityLga: "amac",
    area: "gwarinpa",
    geoPoint: { lat: 9, lng: 7 },
  },
  createdAt: "2026-01-02T00:00:00.000Z",
});
const all = [lekki, ikate, abuja];

describe("filterLandlordListings", () => {
  it("returns everything for the defaults", () => {
    expect(
      filterLandlordListings(all, DEFAULT_LANDLORD_LISTING_FILTERS),
    ).toEqual(all);
  });

  it("matches the query against the title, case-insensitively", () => {
    expect(
      filterLandlordListings(all, {
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        query: "POOL",
      }).map((l) => l.id),
    ).toEqual(["ikate"]);
  });

  it("matches the query against the street and area labels", () => {
    expect(
      filterLandlordListings(all, {
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        query: "admiralty",
      }).map((l) => l.id),
    ).toEqual(["lekki"]);
    expect(
      filterLandlordListings(all, {
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        query: "gwarinpa",
      }).map((l) => l.id),
    ).toEqual(["abuja"]);
  });

  it("filters by status and intent", () => {
    expect(
      filterLandlordListings(all, {
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        status: "pending_review",
      }).map((l) => l.id),
    ).toEqual(["ikate"]);
    expect(
      filterLandlordListings(all, {
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        intent: "buy",
      }).map((l) => l.id),
    ).toEqual(["abuja"]);
  });
});

describe("sortLandlordListings", () => {
  it("sorts newest / oldest by createdAt", () => {
    expect(sortLandlordListings(all, "newest").map((l) => l.id)).toEqual([
      "ikate",
      "lekki",
      "abuja",
    ]);
    expect(sortLandlordListings(all, "oldest").map((l) => l.id)).toEqual([
      "abuja",
      "lekki",
      "ikate",
    ]);
  });

  it("sorts by price in both directions", () => {
    expect(sortLandlordListings(all, "price_desc").map((l) => l.id)).toEqual([
      "abuja",
      "ikate",
      "lekki",
    ]);
    expect(sortLandlordListings(all, "price_asc").map((l) => l.id)).toEqual([
      "lekki",
      "ikate",
      "abuja",
    ]);
  });

  it("sorts by title A–Z and does not mutate the input", () => {
    const input = [...all];
    expect(sortLandlordListings(input, "title").map((l) => l.id)).toEqual([
      "lekki",
      "abuja",
      "ikate",
    ]);
    expect(input).toEqual(all);
  });
});

describe("hasActiveLandlordListingFilters", () => {
  it("is false for the defaults and true once narrowed", () => {
    expect(
      hasActiveLandlordListingFilters(DEFAULT_LANDLORD_LISTING_FILTERS),
    ).toBe(false);
    expect(
      hasActiveLandlordListingFilters({
        ...DEFAULT_LANDLORD_LISTING_FILTERS,
        status: "active",
      }),
    ).toBe(true);
  });
});
