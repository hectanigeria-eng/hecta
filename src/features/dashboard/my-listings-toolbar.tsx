"use client";

import { XCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  type FilterPillOption,
  FilterPillSelect,
} from "@/components/ui/filter-pill-select";
import { SearchField } from "@/components/ui/search-field";
import {
  DEFAULT_LANDLORD_LISTING_FILTERS,
  hasActiveLandlordListingFilters,
  type LandlordListingFilters,
  type LandlordListingSort,
} from "@/lib/landlord-listings";
import type { Intent, ListingStatus } from "@/lib/types";

const STATUS_OPTIONS: readonly FilterPillOption<ListingStatus | "all">[] = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "pending_review", label: "Pending approval" },
  { value: "rejected", label: "Rejected" },
  { value: "draft", label: "Draft" },
  { value: "hidden", label: "Hidden" },
  { value: "suspended", label: "Suspended" },
  { value: "let", label: "Let" },
  { value: "sold", label: "Sold" },
];

const INTENT_OPTIONS: readonly FilterPillOption<Intent | "all">[] = [
  { value: "all", label: "Rent & buy" },
  { value: "rent", label: "For rent" },
  { value: "buy", label: "For sale" },
];

const SORT_OPTIONS: readonly FilterPillOption<LandlordListingSort>[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "title", label: "Title A–Z" },
];

export interface MyListingsToolbarProps {
  filters: LandlordListingFilters;
  sort: LandlordListingSort;
  matchCount: number;
  onFiltersChange: (filters: LandlordListingFilters) => void;
  onSortChange: (sort: LandlordListingSort) => void;
}

/**
 * Search / filter / sort controls for the landlord's own listings. The
 * parent owns the state (and debounces the query) — this only renders the
 * controls and reports changes.
 */
export function MyListingsToolbar({
  filters,
  sort,
  matchCount,
  onFiltersChange,
  onSortChange,
}: MyListingsToolbarProps) {
  const active = hasActiveLandlordListingFilters(filters);

  function update(change: Partial<LandlordListingFilters>) {
    onFiltersChange({ ...filters, ...change });
  }

  return (
    <section
      aria-label="Search, filter and sort your listings"
      className="flex flex-col gap-3"
    >
      <SearchField
        label="Search your listings"
        value={filters.query}
        onValueChange={(query) => update({ query })}
        placeholder="Search by title, street or area…"
      />

      <div className="flex flex-wrap items-center gap-2">
        <FilterPillSelect
          label="Filter by status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onValueChange={(status) => update({ status })}
        />
        <FilterPillSelect
          label="Filter by rent or sale"
          value={filters.intent}
          options={INTENT_OPTIONS}
          onValueChange={(intent) => update({ intent })}
        />
        <FilterPillSelect
          label="Sort listings"
          value={sort}
          options={SORT_OPTIONS}
          onValueChange={onSortChange}
          active={false}
          className="sm:ml-auto"
        />
      </div>

      <p
        aria-live="polite"
        className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-ink"
      >
        <span>
          {matchCount} {matchCount === 1 ? "listing" : "listings"}
          {active ? (matchCount === 1 ? " matches" : " match") : ""}
        </span>
        {active && (
          <Button
            type="button"
            variant="link"
            onClick={() => onFiltersChange(DEFAULT_LANDLORD_LISTING_FILTERS)}
            className="-mx-2 h-11 gap-1 px-2 text-sm font-medium text-primary-600 normal-case tracking-normal"
          >
            <XCircleIcon />
            Clear filters
          </Button>
        )}
      </p>
    </section>
  );
}
