"use client";

import {
  IdentificationCardIcon,
  ProhibitIcon,
  SealCheckIcon,
  UsersThreeIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  type FilterPillOption,
  FilterPillSelect,
} from "@/components/ui/filter-pill-select";
import { SearchField } from "@/components/ui/search-field";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ReviewReasonDialog } from "@/features/admin/review-reason-dialog";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useHydrated } from "@/hooks/use-hydrated";
import {
  canSuspendUser,
  DEFAULT_USER_FILTERS,
  filterUsers,
  type UserActivitySummary,
  type UserFilters,
  userActivitySummary,
} from "@/lib/admin";
import { useHectaStore } from "@/lib/store";
import type { PersonaId, User, UserStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const ROLE_LABEL: Record<PersonaId, string> = {
  anonymous: "Guest",
  tenant: "Tenant",
  landlord: "Landlord",
  admin: "Admin",
};

const ROLE_OPTIONS: readonly FilterPillOption<PersonaId | "all">[] = [
  { value: "all", label: "All roles" },
  { value: "tenant", label: "Tenants" },
  { value: "landlord", label: "Landlords" },
  { value: "admin", label: "Admins" },
];

const STATUS_OPTIONS: readonly FilterPillOption<UserStatus | "all">[] = [
  { value: "all", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

/**
 * Admin users directory — every real account (guests excluded) with their
 * role, trust badges, platform footprint and status. Suspension is the one
 * write here: it blocks the user at the trust gate everywhere without
 * deleting anything, and always records why (the user reads that reason).
 */
export function UsersDirectory() {
  const hydrated = useHydrated();
  const users = useHectaStore((state) => state.users);
  const listings = useHectaStore((state) => state.listings);
  const applications = useHectaStore((state) => state.applications);
  const reports = useHectaStore((state) => state.reports);
  const suspendUser = useHectaStore((state) => state.suspendUser);
  const restoreUser = useHectaStore((state) => state.restoreUser);

  const [filters, setFilters] = useState<UserFilters>(DEFAULT_USER_FILTERS);
  const [suspendTarget, setSuspendTarget] = useState<User | null>(null);
  const debouncedQuery = useDebouncedValue(filters.query);

  const rows = useMemo(
    () =>
      filterUsers(users, { ...filters, query: debouncedQuery }).map((user) => ({
        user,
        activity: userActivitySummary(user.id, listings, applications, reports),
      })),
    [users, filters, debouncedQuery, listings, applications, reports],
  );

  if (!hydrated) {
    return <UsersDirectorySkeleton />;
  }

  const active =
    filters.query.trim() !== "" ||
    filters.role !== "all" ||
    filters.status !== "all";

  async function handleSuspendSubmit(note: string) {
    if (suspendTarget === null) return;
    if (!(await suspendUser(suspendTarget.id, note))) return;
    toast.info(`${suspendTarget.name} suspended.`);
    setSuspendTarget(null);
  }

  async function handleRestore(user: User) {
    if (!(await restoreUser(user.id))) return;
    toast.success(`${user.name} restored.`);
  }

  return (
    <div className="flex flex-col gap-6">
      <UsersToolbar
        filters={filters}
        matchCount={rows.length}
        active={active}
        onFiltersChange={setFilters}
      />

      {rows.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <UsersThreeIcon weight="duotone" className="size-12 text-muted-ink" />
          <h2 className="font-heading text-lg font-semibold text-ink">
            No users match
          </h2>
          <p className="max-w-sm text-sm text-muted-ink">
            Try a different name, or clear the filters.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-hidden rounded-2xl ring-1 ring-border md:block">
            <Table>
              <TableCaption className="sr-only">
                All user accounts on Hecta
              </TableCaption>
              <TableHeader>
                <TableRow>
                  <TableHead scope="col">User</TableHead>
                  <TableHead scope="col">Trust</TableHead>
                  <TableHead scope="col">Activity</TableHead>
                  <TableHead scope="col">Status</TableHead>
                  <TableHead scope="col">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map(({ user, activity }) => (
                  <TableRow key={user.id}>
                    <TableCell className="max-w-72 whitespace-normal">
                      <UserIdentity user={user} />
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <TrustBadges user={user} />
                    </TableCell>
                    <TableCell className="min-w-32 whitespace-normal">
                      <ActivitySummary user={user} activity={activity} />
                    </TableCell>
                    <TableCell>
                      <UserStatusChip user={user} />
                    </TableCell>
                    <TableCell className="text-right">
                      <UserActions
                        user={user}
                        onSuspend={setSuspendTarget}
                        onRestore={handleRestore}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ul className="flex list-none flex-col gap-3 p-0 md:hidden">
            {rows.map(({ user, activity }) => (
              <li key={user.id}>
                <Card size="sm" className="rounded-2xl ring-1 ring-border">
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <UserIdentity user={user} />
                      <UserStatusChip user={user} />
                    </div>
                    <TrustBadges user={user} />
                    <ActivitySummary user={user} activity={activity} />
                    <UserActions
                      user={user}
                      onSuspend={setSuspendTarget}
                      onRestore={handleRestore}
                    />
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>
        </>
      )}

      <ReviewReasonDialog
        open={suspendTarget !== null}
        copy={{
          title: "Suspend this account",
          description:
            suspendTarget === null
              ? ""
              : `${suspendTarget.name} will be blocked from applying, saving and messaging until restored, and will see this reason.`,
          fieldLabel: "Reason",
          submitLabel: "Suspend account",
          destructive: true,
        }}
        formKey={suspendTarget?.id ?? "closed"}
        onCancel={() => setSuspendTarget(null)}
        onSubmit={handleSuspendSubmit}
      />
    </div>
  );
}

interface UsersToolbarProps {
  filters: UserFilters;
  matchCount: number;
  active: boolean;
  onFiltersChange: (filters: UserFilters) => void;
}

function UsersToolbar({
  filters,
  matchCount,
  active,
  onFiltersChange,
}: UsersToolbarProps) {
  function update(change: Partial<UserFilters>) {
    onFiltersChange({ ...filters, ...change });
  }

  return (
    <section
      aria-label="Search and filter users"
      className="flex flex-col gap-3"
    >
      <SearchField
        label="Search users"
        value={filters.query}
        onValueChange={(query) => update({ query })}
        placeholder="Search by name…"
      />
      <div className="flex flex-wrap items-center gap-2">
        <FilterPillSelect
          label="Filter by role"
          value={filters.role}
          options={ROLE_OPTIONS}
          onValueChange={(role) => update({ role })}
        />
        <FilterPillSelect
          label="Filter by status"
          value={filters.status}
          options={STATUS_OPTIONS}
          onValueChange={(status) => update({ status })}
        />
      </div>
      <p
        aria-live="polite"
        className="flex flex-wrap items-center gap-x-1.5 text-sm text-muted-ink"
      >
        <span>
          {matchCount} {matchCount === 1 ? "user" : "users"}
          {active ? (matchCount === 1 ? " matches" : " match") : ""}
        </span>
        {active && (
          <Button
            type="button"
            variant="link"
            onClick={() => onFiltersChange(DEFAULT_USER_FILTERS)}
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

function UserIdentity({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-10">
        <AvatarFallback className="bg-primary-100 text-xs font-semibold text-primary-800">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-semibold text-ink">
          {user.name}
        </span>
        <span className="text-xs text-muted-ink">
          {ROLE_LABEL[user.personaId]}
        </span>
        {user.status === "suspended" && user.suspensionNote !== undefined && (
          <span
            title={user.suspensionNote}
            className="line-clamp-1 text-xs text-destructive"
          >
            {user.suspensionNote}
          </span>
        )}
      </div>
    </div>
  );
}

function TrustBadges({ user }: { user: User }) {
  const badges: Array<{
    key: string;
    label: string;
    icon: typeof SealCheckIcon;
  }> = [];
  if (user.identityVerified) {
    badges.push({
      key: "identity",
      label: "Verified identity",
      icon: IdentificationCardIcon,
    });
  }
  if (user.landlordVerified) {
    badges.push({
      key: "landlord",
      label: "Verified landlord",
      icon: SealCheckIcon,
    });
  }
  if (badges.length === 0) {
    return <span className="text-xs text-muted-ink">Not verified</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {badges.map(({ key, label, icon: Icon }) => (
        <Badge
          key={key}
          className="gap-1 rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium tracking-normal text-primary-800 normal-case ring-1 ring-primary-200"
        >
          <Icon weight="fill" aria-hidden className="size-3.5" />
          {label}
        </Badge>
      ))}
    </div>
  );
}

function ActivitySummary({
  user,
  activity,
}: {
  user: User;
  activity: UserActivitySummary;
}) {
  const parts =
    user.personaId === "landlord"
      ? [
          `${activity.listings} ${activity.listings === 1 ? "listing" : "listings"}`,
          `${activity.reportsFiled} ${activity.reportsFiled === 1 ? "report" : "reports"} filed`,
        ]
      : [
          `${activity.applications} ${activity.applications === 1 ? "application" : "applications"}`,
          `${activity.reportsFiled} ${activity.reportsFiled === 1 ? "report" : "reports"} filed`,
        ];
  return <span className="text-xs text-muted-ink">{parts.join(" · ")}</span>;
}

function UserStatusChip({ user }: { user: User }) {
  const suspended = user.status === "suspended";
  return (
    <Badge
      className={cn(
        "gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tracking-normal normal-case",
        suspended
          ? "bg-destructive/10 text-destructive"
          : "bg-primary-100 text-primary-800",
      )}
    >
      {suspended && (
        <ProhibitIcon weight="fill" aria-hidden className="size-3.5" />
      )}
      {suspended ? "Suspended" : "Active"}
    </Badge>
  );
}

function UserActions({
  user,
  onSuspend,
  onRestore,
}: {
  user: User;
  onSuspend: (user: User) => void;
  onRestore: (user: User) => void;
}) {
  if (!canSuspendUser(user)) return null;
  if (user.status === "suspended") {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Restore ${user.name}`}
        onClick={() => onRestore(user)}
        className="h-11 rounded-full text-xs font-semibold tracking-normal normal-case"
      >
        Restore
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="destructive"
      size="sm"
      aria-label={`Suspend ${user.name}`}
      onClick={() => onSuspend(user)}
      className="h-11 rounded-full text-xs font-semibold tracking-normal normal-case"
    >
      Suspend
    </Button>
  );
}

function UsersDirectorySkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <Skeleton className="h-11 w-full rounded-full" />
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}
