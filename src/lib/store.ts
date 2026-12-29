import { toast } from "sonner";
import { create } from "zustand";
import { api, ApiError, type BootstrapData, type ProfileChanges, setApiAuthContext } from "@/lib/api";
import type {
  ApplicationStatus, IdentityVerificationMethod, IntentProfile, Listing,
  ListingStatus, ReportCategory, ReportStatus, VerificationStatus, VerificationSubmission,
} from "@/lib/types";

const KEY = "hecta-demo";
const GUEST = "anonymous";

export interface HectaState extends BootstrapData {
  _hasHydrated: boolean;
  loadError?: string;
  syncWithBackend: () => Promise<boolean>;
  // actions
  switchPersona: (userId: string) => Promise<boolean>;
  updateProfile: (changes: ProfileChanges) => Promise<boolean>;
  submitIdentityVerification: (input: {
    method: IdentityVerificationMethod;
    reference: string;
  }) => Promise<boolean>;
  reviewIdentityVerification: (
    id: string,
    status: VerificationStatus,
    note?: string,
  ) => Promise<boolean>;
  setIntentProfile: (profile: IntentProfile) => Promise<boolean>;
  toggleSaved: (listingId: string) => Promise<boolean>;
  submitApplication: (listingId: string, message: string) => Promise<boolean>;
  markApplicationStatus: (
    applicationId: string,
    status: ApplicationStatus,
  ) => Promise<boolean>;
  sendMessage: (threadId: string, body: string) => Promise<boolean>;
  submitReport: (
    listingId: string,
    category: ReportCategory,
    reason: string,
  ) => Promise<boolean>;
  createListing: (
    listing: Omit<
      Listing,
      | "id"
      | "createdAt"
      | "lastConfirmedAvailableAt"
      | "reconfirmDueAt"
      | "status"
      | "verifiedProperty"
    >,
  ) => Promise<boolean>;
  setListingStatus: (listingId: string, status: ListingStatus) => Promise<boolean>;
  confirmAvailability: (listingId: string) => Promise<boolean>;
  submitVerification: (
    v: Omit<VerificationSubmission, "id" | "status" | "submittedAt">,
  ) => Promise<boolean>;
  reviewVerification: (
    id: string,
    status: VerificationStatus,
    note?: string,
  ) => Promise<boolean>;
  reviewListing: (listingId: string, approve: boolean, note?: string) => Promise<boolean>;
  resolveReport: (reportId: string, status: ReportStatus, note: string) => Promise<boolean>;
  suspendUser: (userId: string, note: string) => Promise<boolean>;
  restoreUser: (userId: string) => Promise<boolean>;
  resetSession: () => Promise<boolean>;
}

const empty: BootstrapData = {
  activeUserId: GUEST, demo: false, signedIn: false, users: [], listings: [], savedByUser: {},
  applications: [], threads: [], messages: [], reports: [], verifications: [], identityVerifications: [],
};

// Accept the persona from older demo versions. Never merge cached private data into a server response.
export function storedPersona(): string {
  try {
    const saved = JSON.parse(window.localStorage.getItem(KEY) ?? "null");
    const id = saved?.activeUserId ?? saved?.state?.activeUserId;
    return typeof id === "string" && /^[\w-]{1,100}$/.test(id) ? id : GUEST;
  } catch {
    return GUEST;
  }
}

function savePersona(activeUserId: string) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ activeUserId }));
  } catch {
    // Private browsing may disallow storage. The current tab still works.
  }
}

export function leaveDemo() {
  savePersona(GUEST);
  setApiAuthContext(GUEST);
}

function upsert<T extends { id: string }>(rows: T[], record: T) {
  return rows.some(row => row.id === record.id)
    ? rows.map(row => row.id === record.id ? record : row)
    : [...rows, record];
}

function failureMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "Could not save your changes. Please try again.";
}

export const useHectaStore = create<HectaState>()((set, get) => {
  let revision = 0;
  let switching = false;
  let refreshing = false;
  const pending = new Set<string>();

  async function load(userId: string, change = false) {
    if (pending.size || switching || (!change && refreshing)) {
      if (change) toast.info("Please wait for the current action to finish.");
      return false;
    }
    if (change) switching = true;
    else refreshing = true;
    const version = ++revision;
    try {
      let data: BootstrapData;
      try {
        data = await api.getBootstrap(userId);
      } catch (error) {
        if (change || get()._hasHydrated || !(error instanceof ApiError) || error.status !== 401) throw error;
        data = await api.getBootstrap(GUEST);
      }
      if (version !== revision) return false;
      if (change && data.activeUserId !== userId) throw new ApiError("Demo accounts are disabled.", 403);
      const account = data.users.find(user => user.id === data.activeUserId);
      if (!data.demo || data.signedIn) leaveDemo();
      else {
        setApiAuthContext(data.activeUserId, account?.personaId);
        if (change || !get()._hasHydrated) savePersona(data.activeUserId);
      }
      set({ ...data, signedIn: !!data.signedIn, loadError: undefined, _hasHydrated: true });
      return true;
    } catch (error) {
      if (version !== revision) return false;
      const message = error instanceof ApiError ? error.message : "Unable to load the marketplace.";
      if (!get()._hasHydrated) set({ loadError: message });
      else toast.error(message, { id: "marketplace-sync" });
      return false;
    } finally {
      if (change) switching = false;
      else refreshing = false;
    }
  }

  // A confirmed write invalidates any older in-flight refresh. A failed write
  // leaves the last server snapshot and the caller's draft intact.
  async function write<T>(
    key: string,
    request: () => Promise<T>,
    apply: (state: HectaState, result: T) => Partial<BootstrapData>,
  ) {
    if (pending.has(key) || switching || !get()._hasHydrated) return false;
    pending.add(key);
    revision++;
    try {
      const result = await request();
      set(state => apply(state, result));
      return true;
    } catch (error) {
      toast.error(failureMessage(error));
      return false;
    } finally {
      pending.delete(key);
    }
  }

  return {
    ...empty,
    _hasHydrated: false,
    syncWithBackend: () => load(get().signedIn ? GUEST : get()._hasHydrated ? get().activeUserId : storedPersona()),
    switchPersona: userId => load(userId, true),
    resetSession: () => load(GUEST, true),

    updateProfile: changes => write("profile", () => api.updateProfile(changes),
      (state, user) => ({ users: upsert(state.users, user) })),

    setIntentProfile: profile => write("profile", () => api.updateIntentProfile(profile),
      (state, user) => ({ users: upsert(state.users, user) })),

    toggleSaved: listingId => write("saved", () => api.toggleSaved(listingId),
      (state, result) => ({ savedByUser: { [state.activeUserId]: result.ids } })),

    submitApplication: (listingId, message) => write(`apply-${listingId}`, () =>
      api.submitApplication({ listingId, message }), (state, { application, thread, initialMessage }) => ({
        applications: upsert(state.applications, application),
        threads: upsert(state.threads, thread),
        messages: initialMessage ? upsert(state.messages, initialMessage) : state.messages,
      })),

    markApplicationStatus: (applicationId, status) => write(`application-${applicationId}`,
      () => api.updateApplicationStatus(applicationId, status), (state, { application, thread }) => ({
        applications: upsert(state.applications, application),
        threads: thread ? upsert(state.threads, thread) : state.threads,
      })),

    sendMessage: (threadId, body) => write(`chat-${threadId}`, () => api.sendMessage(threadId, body),
      (state, message) => ({ messages: upsert(state.messages, message) })),

    submitReport: (listingId, category, reason) => write(`report-${listingId}`,
      () => api.submitReport({ listingId, category, reason }), (state, { report, autoSuspended }) => ({
        reports: upsert(state.reports, report),
        listings: autoSuspended
          ? state.listings.map(l => l.id === listingId ? { ...l, status: "suspended" as const } : l)
          : state.listings,
      })),

    createListing: input => write("create-listing", () => api.createListing(input),
      (state, listing) => ({ listings: upsert(state.listings, listing) })),
    setListingStatus: (id, status) => write(`listing-${id}`, () => api.updateListingStatus(id, status),
      (state, listing) => ({ listings: upsert(state.listings, listing) })),
    confirmAvailability: id => write(`listing-${id}`, () => api.confirmAvailability(id),
      (state, listing) => ({ listings: upsert(state.listings, listing) })),
    reviewListing: (id, approve, note) => write(`listing-${id}`, () => api.reviewListing(id, approve, note),
      (state, listing) => ({ listings: upsert(state.listings, listing) })),

    submitVerification: input => write("ownership", () => api.submitLandlordVerification(input),
      (state, record) => ({ verifications: upsert(state.verifications, record) })),
    submitIdentityVerification: input => write("identity", () => api.submitIdentityVerification(input),
      (state, record) => ({ identityVerifications: upsert(state.identityVerifications, record) })),
    reviewVerification: (id, status, note) => write(`ownership-${id}`,
      () => api.reviewLandlordVerification(id, status, note), (state, record) => ({
        verifications: upsert(state.verifications, record),
        users: state.users.map(user => user.id === record.landlordId && record.status === "approved"
          ? { ...user, landlordVerified: true } : user),
      })),
    reviewIdentityVerification: (id, status, note) => write(`identity-${id}`,
      () => api.reviewIdentityVerification(id, status, note), (state, record) => ({
        identityVerifications: upsert(state.identityVerifications, record),
        users: state.users.map(user => user.id === record.userId && record.status === "approved"
          ? { ...user, identityVerified: true } : user),
      })),

    resolveReport: (id, status, note) => write(`resolve-${id}`, () => api.resolveReport(id, status, note),
      (state, report) => ({ reports: upsert(state.reports, report) })),
    suspendUser: (id, note) => write(`user-${id}`, () => api.suspendUser(id, note),
      (state, user) => ({ users: upsert(state.users, user) })),
    restoreUser: id => write(`user-${id}`, () => api.restoreUser(id),
      (state, user) => ({ users: upsert(state.users, user) })),
  };
});
