"use client";

import { XCircleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import {
  type FilterPillOption,
  FilterPillSelect,
} from "@/components/ui/filter-pill-select";
import { SearchField } from "@/components/ui/search-field";
import {
  type ApplicationFilters,
  type ApplicationSort,
  DEFAULT_APPLICATION_FILTERS,
  hasActiveApplicationFilters,
} from "@/lib/applications";
import type { ApplicationStatus, PaymentPlan, Timeline } from "@/lib/types";

const STATUS_OPTIONS: readonly FilterPillOption<ApplicationStatus | "all">[] = [
  { value: "all", label: "All statuses" },
  { value: "submitted", label: "New" },
  { value: "viewed", label: "Viewed" },
  { value: "info_requested", label: "Info requested" },
  { value: "accepted", label: "Accepted" },
  { value: "declined", label: "Declined" },
];

const TIMELINE_OPTIONS: readonly FilterPillOption<Timeline | "all">[] = [
  { value: "all", label: "Any timeline" },
  { value: "immediate", label: "Immediate" },
  { value: "within_1_month", label: "Within 1 month" },
  { value: "1_3_months", label: "1–3 months" },
  { value: "exploring", label: "Just exploring" },
];

const PAYMENT_OPTIONS: readonly FilterPillOption<PaymentPlan | "all">[] = [
  { value: "all", label: "Any payment plan" },
  { value: "full", label: "Full payment" },
  { value: "mortgage", label: "Mortgage" },
  { value: "instalments", label: "Instalments" },
];

const SORT_OPTIONS: readonly FilterPillOption<ApplicationSort>[] = [
  { value: "qualification", label: "Best match first" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Applicant A–Z" },
];

export interface ApplicationsToolbarProps {
  filters: ApplicationFilters;
  sort: ApplicationSort;
  /** Applications matching the current filters, across every listing. */
  matchCount: number;
  onFiltersChange: (filters: ApplicationFilters) => void;
  onSortChange: (sort: ApplicationSort) => void;
}

/**
 * Search / filter / sort controls for the landlord's applications inbox.
 * The parent owns the state (and debounces the query before filtering) —
 * this component only renders controls and reports changes.
 */
export function ApplicationsToolbar({
  filters,
  sort,
  matchCount,
  onFiltersChange,
  onSortChange,
}: ApplicationsToolbarProps) {
  const active = hasActiveApplicationFilters(filters);

  function update(change: Partial<ApplicationFilters>) {
    onFiltersChange({ ...filters, ...change });
  }

  return (
    <section
      aria-label="Search, filter and sort applications"
      className="flex flex-col gap-3"
    >
      <SearchField
        label="Search applicants"
        value={filters.query}
        onValueChange={(query) => update({ query })}
        placeholder="Search by applicant name or message…"
      />

      <div className="flex flex-wrap items-center gap-2">
        <FilterPillSelect
          label="Filter by status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onValueChange={(status) => update({ status })}
        />
        <FilterPillSelect
          label="Filter by move timeline"
          value={filters.timeline}
          options={TIMELINE_OPTIONS}
          onValueChange={(timeline) => update({ timeline })}
        />
        <FilterPillSelect
          label="Filter by payment plan"
          value={filters.paymentPlan}
          options={PAYMENT_OPTIONS}
          onValueChange={(paymentPlan) => update({ paymentPlan })}
        />
        <FilterPillSelect
          label="Sort applications"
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
          {matchCount} {matchCount === 1 ? "application" : "applications"}
          {active ? (matchCount === 1 ? " matches" : " match") : ""}
        </span>
        {active && (
          <Button
            type="button"
            variant="link"
            onClick={() => onFiltersChange(DEFAULT_APPLICATION_FILTERS)}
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
