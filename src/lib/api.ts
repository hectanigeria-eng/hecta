import type {
  Application,
  ApplicationStatus,
  ChatMessage,
  CostBreakdown,
  IdentityVerificationMethod,
  IdentityVerificationSubmission,
  Intent,
  IntentProfile,
  LeaseType,
  Listing,
  ListingStatus,
  MessageThread,
  PersonaId,
  PropertyType,
  Report,
  ReportCategory,
  ReportStatus,
  ServicedLevel,
  User,
  VerificationStatus,
  VerificationSubmission,
} from "./types";

export interface BootstrapData {
  activeUserId: string;
  demo: boolean;
  signedIn?: boolean;
  users: User[];
  listings: Listing[];
  applications: Application[];
  threads: MessageThread[];
  messages: ChatMessage[];
  reports: Report[];
  verifications: VerificationSubmission[];
  identityVerifications: IdentityVerificationSubmission[];
  savedByUser: Record<string, string[]>;
}

export interface DeviceSession {
  id: string;
  current: boolean;
  userAgent?: string;
  createdAt: string;
  expiresAt: string;
}

export type AccountResult = { user: User; needsVerification?: false } | { needsVerification: true };
export type ProfileChanges = { name: string; phone: string | null; city: string | null };

export interface QuotaInfo {
  dayRemaining: number;
  monthRemaining: number;
  dailyLimit: number;
  monthlyLimit: number;
}

export interface ListingDetailResponse {
  listing: Listing;
  costBreakdown: CostBreakdown;
  comparableMedianPrice?: number;
  isSuspiciousPrice: boolean;
  similarListings: Listing[];
}

export interface SearchListingsParams {
  intent?: Intent;
  state?: string;
  cityLga?: string;
  areas?: string[];
  priceMin?: number;
  priceMax?: number;
  propertyTypes?: PropertyType[];
  bedroomsMin?: number;
  bathroomsMin?: number;
  furnishing?: string;
  serviced?: ServicedLevel;
  petsAllowed?: boolean;
  leaseType?: LeaseType;
  amenities?: string[];
  verifiedOnly?: boolean;
  moveInBy?: string;
  sort?: "newest" | "price_asc" | "price_desc" | "freshness";
  page?: number;
  perPage?: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  [key: string]: unknown;
}

export class ApiError extends Error {
  public status: number;
  public details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

function getBaseUrl(): string {
  if (typeof window !== "undefined") return process.env.NEXT_PUBLIC_API_URL || "/api";
  const origin = process.env.INTERNAL_API_URL ||
    (process.env.NEXT_PUBLIC_API_URL?.startsWith("http") ? process.env.NEXT_PUBLIC_API_URL : undefined) ||
    "http://localhost:4000";
  return `${origin.replace(/\/+$/, "").replace(/\/api$/, "")}/api`;
}

let currentActiveUserId = "anonymous";
let currentPersonaId: PersonaId = "anonymous";

export function setApiAuthContext(userId: string, personaId?: PersonaId) {
  currentActiveUserId = userId;
  currentPersonaId = personaId ?? "anonymous";
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = getBaseUrl().replace(/\/+$/, "");
  const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  const headers = new Headers(options.headers || {});
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("x-user-id")) {
    headers.set("x-user-id", currentActiveUserId);
  }
  if (!headers.has("x-persona-id") && currentPersonaId) {
    headers.set("x-persona-id", currentPersonaId);
  }

  let response: Response;
  try {
    response = await fetch(url, {
      cache: "no-store",
      credentials: "include",
      signal: AbortSignal.timeout(30000),
      ...options,
      headers,
    });
  } catch {
    throw new ApiError("Could not reach Hecta. Check your connection and try again.", 0);
  }

  const json = await response.json().catch(() => null);
  if (!json || typeof json !== "object") {
    throw new ApiError("Hecta is unavailable. Please try again.", response.status);
  }
  if (!response.ok || json.success === false) {
    const issue = json.details?.[0];
    const message = issue?.message
      ? [issue.field, issue.message].filter(Boolean).join(" — ")
      : json.error || json.message || "Unable to complete your request.";
    throw new ApiError(message, response.status, json);
  }
  return json as T;
}

function accountRequest<T = ApiResponse>(path: string, body: object = {}) {
  return request<T>(`/auth/${path}`, { method: "POST", body: JSON.stringify(body) });
}

export const api = {
  // System & Bootstrap
  async getBootstrap(userId?: string): Promise<BootstrapData> {
    const res = await request<ApiResponse<BootstrapData>>("/meta/bootstrap", {
      headers: userId ? { "x-user-id": userId } : undefined,
    });
    if (!res.data) throw new ApiError("Unable to load your marketplace.", 502);
    return res.data;
  },

  async joinWaitlist(form: FormData) {
    await request<ApiResponse>("/meta/waitlist", {
      method: "POST",
      body: JSON.stringify(Object.fromEntries(form)),
    });
  },

  async getHealth(): Promise<{ status: string; database: string }> {
    return request<{ status: string; database: string }>("/health");
  },

  // Auth & Persona
  register(input: { name: string; email: string; password: string; personaId: "landlord" | "tenant" }) {
    return accountRequest<AccountResult>("register", input);
  },
  login(email: string, password: string) {
    return accountRequest<AccountResult>("login", { email, password });
  },
  logout: () => accountRequest("logout"),
  forgotPassword: (email: string) => accountRequest("forgot-password", { email }),
  resetPassword: (token: string, newPassword: string) => accountRequest("reset-password", { token, newPassword }),
  verifyEmail: (token: string) => accountRequest("verify-email", { token }),
  resendVerification: (email: string) => accountRequest("resend-verification", { email }),
  changePassword: (currentPassword: string, newPassword: string) =>
    accountRequest("change-password", { currentPassword, newPassword }),
  async updateProfile(changes: ProfileChanges) {
    const result = await request<{ user: User }>("/auth/profile", { method: "PATCH", body: JSON.stringify(changes) });
    return result.user;
  },
  async sessions() {
    const result = await request<{ data: DeviceSession[] }>("/auth/sessions");
    return result.data;
  },
  revokeSession: (id: string) => request<ApiResponse>(`/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }),

  async switchPersona(
    userId?: string,
    personaId?: PersonaId
  ): Promise<{ user: User; quota?: QuotaInfo }> {
    const res = await request<
      ApiResponse & { user: User; quota?: QuotaInfo }
    >("/auth/switch-persona", {
      method: "POST",
      body: JSON.stringify({ userId, personaId }),
    });
    if (res.user) {
      setApiAuthContext(res.user.id, res.user.personaId);
    }
    return { user: res.user, quota: res.quota };
  },

  async getMe(): Promise<{
    user: User;
    quota?: QuotaInfo;
    savedListingIds: string[];
  }> {
    const res = await request<
      ApiResponse & {
        user: User;
        quota?: QuotaInfo;
        savedListingIds: string[];
      }
    >("/auth/me");
    return {
      user: res.user,
      quota: res.quota,
      savedListingIds: res.savedListingIds || [],
    };
  },

  async updateIntentProfile(profile: IntentProfile): Promise<User> {
    const res = await request<ApiResponse & { user: User }>(
      "/auth/intent-profile",
      {
        method: "PUT",
        body: JSON.stringify(profile),
      }
    );
    return res.user;
  },

  // Listings
  async searchListings(params: SearchListingsParams = {}) {
    const searchParams = new URLSearchParams();
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null) {
        if (Array.isArray(val)) {
          searchParams.append(key, val.join(","));
        } else {
          searchParams.append(key, String(val));
        }
      }
    }
    const query = searchParams.toString();
    return request<
      ApiResponse<Listing[]> & {
        pagination: { page: number; perPage: number; total: number; totalPages: number };
      }
    >(`/listings${query ? `?${query}` : ""}`);
  },

  async getListingById(id: string): Promise<ListingDetailResponse> {
    const res = await request<ApiResponse<ListingDetailResponse>>(`/listings/${encodeURIComponent(id)}`);
    return res.data!;
  },

  async getSimilarListings(id: string): Promise<Listing[]> {
    const res = await request<ApiResponse<Listing[]>>(`/listings/${id}/similar`);
    return res.data || [];
  },

  async getSavedListings(): Promise<Listing[]> {
    const res = await request<ApiResponse<Listing[]>>("/listings/saved");
    return res.data || [];
  },

  async toggleSaved(listingId: string): Promise<{ saved: boolean; ids: string[] }> {
    const res = await request<ApiResponse<{ saved: boolean; ids: string[] }>>(
      "/listings/saved/toggle",
      {
        method: "POST",
        body: JSON.stringify({ listingId }),
      }
    );
    return res.data!;
  },

  async getLandlordListings(): Promise<Listing[]> {
    const res = await request<ApiResponse<Listing[]>>("/listings/my");
    return res.data || [];
  },

  async createListing(
    listing: Omit<
      Listing,
      | "id"
      | "landlordId"
      | "createdAt"
      | "lastConfirmedAvailableAt"
      | "reconfirmDueAt"
      | "status"
      | "verifiedProperty"
    >
  ): Promise<Listing> {
    const res = await request<ApiResponse<Listing>>("/listings", {
      method: "POST",
      body: JSON.stringify(listing),
    });
    return res.data!;
  },

  async updateListingStatus(
    listingId: string,
    status: ListingStatus
  ): Promise<Listing> {
    const res = await request<ApiResponse<Listing>>(`/listings/${listingId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    return res.data!;
  },

  async confirmAvailability(listingId: string): Promise<Listing> {
    const res = await request<ApiResponse<Listing>>(
      `/listings/${listingId}/confirm-availability`,
      {
        method: "POST",
      }
    );
    return res.data!;
  },

  // Applications
  async getQuota(): Promise<QuotaInfo> {
    const res = await request<ApiResponse & { quota: QuotaInfo }>("/applications/quota");
    return res.quota;
  },

  async submitApplication(input: {
    listingId: string;
    message: string;
    intentProfile?: IntentProfile;
  }): Promise<{ application: Application; threadId: string; thread: MessageThread; initialMessage?: ChatMessage }> {
    const res = await request<
      ApiResponse<{ application: Application; threadId: string; thread: MessageThread; initialMessage?: ChatMessage }>
    >("/applications", {
      method: "POST",
      body: JSON.stringify(input),
    });
    return res.data!;
  },

  async getMyApplications(): Promise<Array<Application & { listing?: Listing }>> {
    const res = await request<ApiResponse<Array<Application & { listing?: Listing }>>>(
      "/applications/my"
    );
    return res.data || [];
  },

  async getLandlordApplications(): Promise<
    Array<Application & { listing?: Listing; applicant?: User }>
  > {
    const res = await request<
      ApiResponse<Array<Application & { listing?: Listing; applicant?: User }>>
    >("/applications/landlord");
    return res.data || [];
  },

  async updateApplicationStatus(
    applicationId: string,
    status: ApplicationStatus
  ) {
    const res = await request<ApiResponse<Application> & { thread?: MessageThread }>(
      `/applications/${applicationId}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
    return { application: res.data!, thread: res.thread };
  },

  // Messaging
  async getThreads(): Promise<MessageThread[]> {
    const res = await request<ApiResponse<MessageThread[]>>("/messages");
    return res.data || [];
  },

  async getThreadMessages(threadId: string): Promise<{
    thread: MessageThread;
    listing?: Listing;
    otherUser?: User;
    messages: ChatMessage[];
  }> {
    const res = await request<
      ApiResponse<{
        thread: MessageThread;
        listing?: Listing;
        otherUser?: User;
        messages: ChatMessage[];
      }>
    >(`/messages/${threadId}/messages`);
    return res.data!;
  },

  async sendMessage(threadId: string, body: string): Promise<ChatMessage> {
    const res = await request<ApiResponse<ChatMessage>>(
      `/messages/${threadId}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ body }),
      }
    );
    return res.data!;
  },

  async ensureThread(applicationId: string): Promise<MessageThread> {
    const res = await request<ApiResponse<MessageThread>>("/messages/ensure-thread", {
      method: "POST",
      body: JSON.stringify({ applicationId }),
    });
    return res.data!;
  },

  // Verifications
  async submitLandlordVerification(payload: {
    nin: string;
    propertyAddress: string;
    ownershipDocType: string;
    legitimacyDoc?: "survey_plan" | "luc_receipt" | "none";
  }): Promise<VerificationSubmission> {
    const res = await request<ApiResponse<VerificationSubmission>>(
      "/verifications/landlord",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return res.data!;
  },

  async getLandlordVerificationStatus(): Promise<{
    landlordVerified: boolean;
    submissions: VerificationSubmission[];
  }> {
    const res = await request<
      ApiResponse & {
        landlordVerified: boolean;
        submissions: VerificationSubmission[];
      }
    >("/verifications/landlord/status");
    return {
      landlordVerified: res.landlordVerified,
      submissions: res.submissions || [],
    };
  },

  async submitIdentityVerification(payload: {
    method: IdentityVerificationMethod;
    reference: string;
  }): Promise<IdentityVerificationSubmission> {
    const res = await request<ApiResponse<IdentityVerificationSubmission>>(
      "/verifications/identity",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
    return res.data!;
  },

  async getIdentityVerificationStatus(): Promise<{
    identityVerified: boolean;
    submissions: IdentityVerificationSubmission[];
  }> {
    const res = await request<
      ApiResponse & {
        identityVerified: boolean;
        submissions: IdentityVerificationSubmission[];
      }
    >("/verifications/identity/status");
    return {
      identityVerified: res.identityVerified,
      submissions: res.submissions || [],
    };
  },

  // Reports
  async submitReport(payload: {
    listingId: string;
    category: ReportCategory;
    reason: string;
  }): Promise<{ report: Report; autoSuspended: boolean }> {
    const res = await request<
      ApiResponse<{ report: Report; autoSuspended: boolean }>
    >("/reports", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    return res.data!;
  },

  // Admin moderation
  async getAdminOverview() {
    const res = await request<ApiResponse<Record<string, number>>>("/admin/overview");
    return res.data!;
  },

  async getPendingListings(): Promise<Array<{ listing: Listing; landlord?: User }>> {
    const res = await request<ApiResponse<Array<{ listing: Listing; landlord?: User }>>>(
      "/admin/listings"
    );
    return res.data || [];
  },

  async reviewListing(
    listingId: string,
    approve: boolean,
    note?: string
  ): Promise<Listing> {
    const res = await request<ApiResponse<Listing>>(
      `/admin/listings/${listingId}/review`,
      {
        method: "POST",
        body: JSON.stringify({ approve, note }),
      }
    );
    return res.data!;
  },

  async getAdminLandlordVerifications(): Promise<VerificationSubmission[]> {
    const res = await request<ApiResponse<VerificationSubmission[]>>(
      "/admin/verifications/landlords"
    );
    return res.data || [];
  },

  async reviewLandlordVerification(
    id: string,
    status: VerificationStatus,
    reviewNote?: string
  ): Promise<VerificationSubmission> {
    const res = await request<ApiResponse<VerificationSubmission>>(
      `/admin/verifications/landlords/${id}/review`,
      {
        method: "POST",
        body: JSON.stringify({ status, reviewNote }),
      }
    );
    return res.data!;
  },

  async getAdminIdentityVerifications(): Promise<IdentityVerificationSubmission[]> {
    const res = await request<ApiResponse<IdentityVerificationSubmission[]>>(
      "/admin/verifications/identities"
    );
    return res.data || [];
  },

  async reviewIdentityVerification(
    id: string,
    status: VerificationStatus,
    reviewNote?: string
  ): Promise<IdentityVerificationSubmission> {
    const res = await request<ApiResponse<IdentityVerificationSubmission>>(
      `/admin/verifications/identities/${id}/review`,
      {
        method: "POST",
        body: JSON.stringify({ status, reviewNote }),
      }
    );
    return res.data!;
  },

  async getAdminReports(): Promise<Report[]> {
    const res = await request<ApiResponse<Report[]>>("/admin/reports");
    return res.data || [];
  },

  async resolveReport(
    id: string,
    status: ReportStatus,
    resolutionNote: string
  ): Promise<Report> {
    const res = await request<ApiResponse<Report>>(`/admin/reports/${id}/resolve`, {
      method: "POST",
      body: JSON.stringify({ status, resolutionNote }),
    });
    return res.data!;
  },

  async getAdminUsers(): Promise<User[]> {
    const res = await request<ApiResponse<User[]>>("/admin/users");
    return res.data || [];
  },

  async suspendUser(id: string, note: string): Promise<User> {
    const res = await request<ApiResponse<User>>(
      `/admin/users/${id}/suspend`,
      {
        method: "POST",
        body: JSON.stringify({ note }),
      }
    );
    return res.data!;
  },

  async restoreUser(id: string): Promise<User> {
    const res = await request<ApiResponse<User>>(
      `/admin/users/${id}/restore`,
      {
        method: "POST",
      }
    );
    return res.data!;
  },
};
