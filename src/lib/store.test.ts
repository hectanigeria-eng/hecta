import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, type BootstrapData } from "@/lib/api";
import {
  MOCK_USERS, MOCK_APPLICATIONS, MOCK_IDENTITY_VERIFICATIONS, MOCK_LISTINGS,
  MOCK_MESSAGES, MOCK_REPORTS, MOCK_THREADS, MOCK_VERIFICATIONS,
} from "@/lib/mock";
import { useHectaStore } from "@/lib/store";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), info: vi.fn() } }));

const state = useHectaStore.getState;
const fixture = (): BootstrapData => structuredClone({
  activeUserId: "user-tunde", demo: true, signedIn: false, users: MOCK_USERS, listings: MOCK_LISTINGS,
  applications: MOCK_APPLICATIONS, messages: MOCK_MESSAGES, threads: MOCK_THREADS,
  identityVerifications: MOCK_IDENTITY_VERIFICATIONS, verifications: MOCK_VERIFICATIONS,
  reports: MOCK_REPORTS, savedByUser: {},
});
const unavailable = new ApiError("Connection failed", 503);

beforeEach(() => {
  useHectaStore.setState({ ...fixture(), _hasHydrated: true, loadError: undefined });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("Account-scoped data", () => {
  it("never persists a real account ID and drops its private state when the session expires", async () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { localStorage: { getItem: () => null, setItem } });
    const user = { ...MOCK_USERS[1], id: "registered", email: "private@example.test" };
    const account = { ...fixture(), activeUserId: user.id, users: [user], demo: false, signedIn: true };
    const guest = { ...fixture(), users: [], activeUserId: "anonymous", messages: [], threads: [] };
    const load = vi.spyOn(api, "getBootstrap").mockResolvedValueOnce(account).mockResolvedValueOnce(guest);
    await state().syncWithBackend();
    expect(state().signedIn).toBe(true);
    expect(setItem).toHaveBeenCalledWith("hecta-demo", '{"activeUserId":"anonymous"}');
    expect(JSON.stringify(setItem.mock.calls)).not.toContain("registered");
    await state().syncWithBackend();
    expect(load).toHaveBeenLastCalledWith("anonymous");
    expect(state().signedIn).toBe(false);
    expect(state().users).toEqual([]);
    expect(state().messages).toEqual([]);
  });

  it("applies only profile updates confirmed by the server", async () => {
    const changes = { name: "Full Name", city: "Lagos", phone: null };
    const user = { ...MOCK_USERS[1], id: "registered", name: "Full Name", city: "Lagos" };
    vi.spyOn(api, "updateProfile").mockResolvedValueOnce(user).mockRejectedValueOnce(unavailable);
    expect(await state().updateProfile(changes)).toBe(true);
    expect(await state().updateProfile({ ...changes, name: "Rejected" })).toBe(false);
    expect(state().users.find(person => person.id === user.id)).toEqual(user);
  });

  it("restores only a legacy account ID and replaces all cached rows, including empty lists", async () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { localStorage: {
      getItem: () => JSON.stringify({ version: 3, state: fixture() }), setItem,
    } });
    useHectaStore.setState({ _hasHydrated: false });
    const server = { ...fixture(), listings: [], messages: [], threads: [] };
    const load = vi.spyOn(api, "getBootstrap").mockResolvedValue(server);
    await state().syncWithBackend();
    expect(load).toHaveBeenCalledWith("user-tunde");
    expect(state().listings).toEqual([]);
    expect(state().messages).toEqual([]);
    expect(setItem).toHaveBeenCalledWith("hecta-demo", '{"activeUserId":"user-tunde"}');
  });

  it("offers a retry if the initial load fails", async () => {
    useHectaStore.setState(useHectaStore.getInitialState());
    vi.spyOn(api, "getBootstrap").mockRejectedValueOnce(unavailable).mockResolvedValue(fixture());
    expect(await state().syncWithBackend()).toBe(false);
    expect(state()._hasHydrated).toBe(false);
    expect(state().loadError).toBeTruthy();
    expect(await state().syncWithBackend()).toBe(true);
    expect(state().loadError).toBeUndefined();
  });

  it("keeps the current account on a failed persona switch", async () => {
    vi.spyOn(api, "getBootstrap").mockRejectedValue(unavailable);
    expect(await state().switchPersona("user-admin")).toBe(false);
    expect(state().activeUserId).toBe("user-tunde");
  });

  it("returns to the guest snapshot without issuing a database reset", async () => {
    const guest = { ...fixture(), activeUserId: "anonymous", savedByUser: {}, threads: [], messages: [] };
    const load = vi.spyOn(api, "getBootstrap").mockResolvedValue(guest);
    await state().resetSession();
    expect(load).toHaveBeenCalledWith("anonymous");
    expect(state().activeUserId).toBe("anonymous");
    expect(state().threads).toEqual([]);
    expect(state().messages).toEqual([]);
  });

  it("an old refresh cannot replace the results of a newer mutation", async () => {
    let finish!: (data: BootstrapData) => void;
    vi.spyOn(api, "getBootstrap").mockReturnValue(new Promise(resolve => { finish = resolve; }));
    vi.spyOn(api, "toggleSaved").mockResolvedValue({ saved: true, ids: ["listing-4", "listing-8"] });
    const refresh = state().syncWithBackend();
    await state().toggleSaved("listing-8");
    finish(fixture());
    await refresh;
    expect(state().savedByUser["user-tunde"]).toEqual(["listing-4", "listing-8"]);
  });
});

describe("Confirmed application and messaging writes", () => {
  it("uses the exact database IDs and initial message returned by the server", async () => {
    const application = { ...MOCK_APPLICATIONS[0], id: "server-app", listingId: "listing-2" };
    const thread = { ...MOCK_THREADS[0], id: "server-thread", applicationId: application.id, listingId: "listing-2" };
    const initialMessage = { ...MOCK_MESSAGES[0], id: "server-message", threadId: thread.id };
    vi.spyOn(api, "submitApplication").mockResolvedValue({ application, thread, initialMessage, threadId: thread.id });
    const request = state().submitApplication(application.listingId, initialMessage.body);
    expect(state().applications).toHaveLength(MOCK_APPLICATIONS.length);
    expect(await request).toBe(true);
    expect(state().applications.at(-1)).toEqual(application);
    expect(state().threads.at(-1)).toEqual(thread);
    expect(state().messages.at(-1)).toEqual(initialMessage);
  });

  it.each(["accepted", "info_requested", "declined"] as const)("merges a %s response", async status => {
    const application = { ...MOCK_APPLICATIONS[1], status };
    const thread = status === "declined" ? undefined :
      { ...MOCK_THREADS[0], id: "thread-2", applicationId: application.id };
    vi.spyOn(api, "updateApplicationStatus").mockResolvedValue({ application, thread });
    await state().markApplicationStatus(application.id, status);
    await state().markApplicationStatus(application.id, status);
    expect(state().applications[1]).toEqual(application);
    expect(state().threads.filter(t => t.applicationId === application.id)).toHaveLength(thread ? 1 : 0);
  });

  it("never displays failed messages, applications or saves", async () => {
    vi.spyOn(api, "submitApplication").mockRejectedValue(unavailable);
    vi.spyOn(api, "sendMessage").mockRejectedValue(unavailable);
    vi.spyOn(api, "toggleSaved").mockRejectedValue(unavailable);
    expect(await state().submitApplication("listing-3", "Hello")).toBe(false);
    expect(await state().sendMessage("thread-1", "Hello")).toBe(false);
    expect(await state().toggleSaved("listing-4")).toBe(false);
    expect(state().messages).toEqual(MOCK_MESSAGES);
    expect(state().applications).toEqual(MOCK_APPLICATIONS);
    expect(state().savedByUser).toEqual({});
  });

  it("blocks duplicate clicks while sending the same message", async () => {
    const send = vi.spyOn(api, "sendMessage").mockResolvedValue({ ...MOCK_MESSAGES[0], id: "new-id" });
    await Promise.all([state().sendMessage("thread-1", "Hi"), state().sendMessage("thread-1", "Hi")]);
    expect(send).toHaveBeenCalledTimes(1);
    expect(state().messages.at(-1)?.id).toBe("new-id");
  });
});

describe("Moderation", () => {
  it.each([true, false])("reflects listing approval %s", async approved => {
    const decision = { ...MOCK_LISTINGS[30], status: approved ? "active" as const : "rejected" as const,
      verifiedProperty: approved, reviewNote: approved ? undefined : "Incorrect address" };
    vi.spyOn(api, "reviewListing").mockResolvedValue(decision);
    await state().reviewListing(decision.id, approved, decision.reviewNote);
    expect(state().listings[30]).toEqual(decision);
  });

  it("uses the server's confirmation timestamps", async () => {
    const updated = { ...MOCK_LISTINGS[0], reconfirmDueAt: "2028-01-01T00:00:00Z" };
    vi.spyOn(api, "confirmAvailability").mockResolvedValue(updated);
    await state().confirmAvailability(updated.id);
    expect(state().listings[0]).toEqual(updated);
  });

  it.each([true, false])("applies only the server's auto-suspension decision (%s)", async autoSuspended => {
    const report = { ...MOCK_REPORTS[0], id: "r-new", targetListingId: "listing-1" };
    vi.spyOn(api, "submitReport").mockResolvedValue({ report, autoSuspended });
    await state().submitReport(report.targetListingId, report.category, report.reason);
    expect(state().reports.at(-1)).toEqual(report);
    expect(state().listings[0].status).toBe(autoSuspended ? "suspended" : "active");
  });

  it("stores the resolution timestamp and moderator note", async () => {
    const report = { ...MOCK_REPORTS[0], status: "actioned" as const,
      resolutionNote: "Owner notified.", resolvedAt: new Date().toISOString() };
    vi.spyOn(api, "resolveReport").mockResolvedValue(report);
    await state().resolveReport(report.id, report.status, report.resolutionNote);
    expect(state().reports[0]).toEqual(report);
  });

  it("updates the correct landlord's badge", async () => {
    const record = { ...MOCK_VERIFICATIONS[1], status: "approved" as const };
    vi.spyOn(api, "reviewLandlordVerification").mockResolvedValue(record);
    await state().reviewVerification(record.id, record.status);
    expect(state().users.find(u => u.id === record.landlordId)?.landlordVerified).toBe(true);
    expect(state().users.find(u => u.id === "user-admin")?.landlordVerified).toBe(false);
  });

  it("matches a resubmitted identity by ID before applying the admin decision", async () => {
    const record = { ...MOCK_IDENTITY_VERIFICATIONS[3], method: "otp" as const };
    vi.spyOn(api, "submitIdentityVerification").mockResolvedValue(record);
    await state().submitIdentityVerification(record);
    expect(state().identityVerifications.filter(v => v.id === record.id)).toEqual([record]);
    expect(state().users.find(u => u.id === record.userId)?.identityVerified).toBe(false);
    vi.spyOn(api, "reviewIdentityVerification").mockResolvedValue({ ...record, status: "approved" });
    await state().reviewIdentityVerification(record.id, "approved");
    expect(state().users.find(u => u.id === record.userId)?.identityVerified).toBe(true);
  });

  it("persists the suspension and clears it on restore", async () => {
    const user = MOCK_USERS[1];
    const suspended = { ...user, status: "suspended" as const, suspensionNote: "Repeated spam." };
    vi.spyOn(api, "suspendUser").mockResolvedValue(suspended);
    vi.spyOn(api, "restoreUser").mockResolvedValue(user);
    await state().suspendUser(user.id, suspended.suspensionNote);
    expect(state().users[1]).toEqual(suspended);
    await state().restoreUser(user.id);
    expect(state().users[1]).toEqual(user);
  });
});
