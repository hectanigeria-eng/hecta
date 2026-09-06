# User feedback round 1 — design

Date: 2026-09-06. Source: first round of user feedback on the platform
prototype (tenant, landlord, admin flows).

## 1. Tenant: no budget when applying

The intent profile drops `budgetMin` / `budgetMax` entirely. The listing
already states its price and full move-in cost, so a budget range adds friction
without adding signal.

- `IntentProfile` becomes `{ timeline, paymentPlan }`.
- `qualificationScore` reweights to timeline (max 60) + payment plan (max 40)
  so the 0–100 scale and the 70/40 tier thresholds are unchanged.
- Applications inbox loses the budget and "covers move-in cost" chips.
- Store version bumps so persisted browsers reseed.

## 2. Tenant: no "Contact" before applying

`ActionBar` keeps Apply + Save. The `origin: "contact"` variant of
`ApplyDialog` and the contact handler go away. Messaging still unlocks only
when a landlord accepts or requests info (PRD AP-04).

## 3. Landlord: search, filter, sort applications

New `src/lib/applications.ts` (pure, unit tested):

- `filterApplications(apps, criteria, users)` — free-text query over applicant
  name + message, status, timeline, payment plan.
- `sortApplications(apps, sort, listings, users)` — `qualification`
  (default), `newest`, `oldest`, `name`.

`ApplicationsInbox` gains an `ApplicationsToolbar` (search input debounced
300ms, shadcn Selects for status / timeline / payment plan / sort, result count,
clear button). Grouping by listing is preserved.

## 4. Admin: verify tenants as well as landlords

Tenant identity checks become an admin-reviewed queue rather than instant.

- New `IdentityVerificationSubmission { id, userId, userName, method
  ("vnin" | "otp"), reference (masked), status: VerificationStatus,
  submittedAt, reviewNote? }` and store slice `identityVerifications`.
- Identity wizard calls `submitIdentityVerification({ method, reference })`
  instead of `completeIdentityVerification`. Success step copy becomes
  "submitted — under review".
- `reviewIdentityVerification(id, status, note?)`: `approved` sets
  `identityVerified` on the user; `rejected` clears it.
- `useSession` exposes `identityVerificationStatus` for the active user.
  `GateDialog` renders a pending state (no verify CTA) and a rejected state
  (note + try again).
- `/admin/verifications` gets Landlords / Tenants tabs. Tenant detail shows
  method, masked reference, liveness check, Approve / Request more info /
  Reject with reason. Sidebar badge and overview counts include both.
- Seed: Tunde + Chidi + Fatima approved; new tenant Ngozi Okafor has a
  pending submission.

## 5. Reports: notes on dismiss / actioned; map under modal

- `Report` gains `resolutionNote` and `resolvedAt`. `resolveReport(id, status,
  note)` requires the note.
- Dismiss / Mark actioned open a shared `ReviewReasonDialog`
  (`src/features/admin/review-reason-dialog.tsx`, extracted from the landlord
  verification queue) with action-specific copy.
- Reports queue gets Open / Resolved tabs; resolved rows show outcome + note.
- The reporter's "already reported" dialog shows the outcome and note once
  resolved.
- `ListingMap` wrapper always gets `relative isolate` so Leaflet's internal
  z-indexes (400/1000) can't escape above the dialog overlay (z-50).

## 6. Admin: manage users

- `User` gains `status: "active" | "suspended"` and `suspensionNote?`.
- Store: `suspendUser(userId, note)`, `restoreUser(userId)`.
- `src/lib/admin.ts`: `filterUsers(users, { query, role, status })`,
  `userActivitySummary(userId, listings, applications, reports)`.
- New `/admin/users` route + `UsersDirectory` feature: toolbar (search, role,
  status) and a table (name, role, trust badges, listings, applications,
  reports filed, status, Suspend / Restore). Admin and anonymous rows are not
  suspendable.
- Suspended users are blocked at the trust gate with an "account suspended"
  state. Listings are not auto-suspended (admin does that from Reports).

## Out of scope / follow-ups

- Auto-hiding a suspended landlord's listings.
- Persisting "flag reporter" beyond the session stub.
