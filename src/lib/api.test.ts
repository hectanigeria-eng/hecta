import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, setApiAuthContext } from "@/lib/api";

describe("API Client (src/lib/api.ts)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    setApiAuthContext("test-user-id", "tenant");
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("uses cookies and sends password and recovery credentials in POST bodies only", async () => {
    const fetcher = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ success: true, user: { id: "registered" } }));
    global.fetch = fetcher as typeof global.fetch;
    await api.login("user@example.test", "a private password");
    await api.resetPassword("private-reset-token", "another private password");
    await api.logout();
    expect(fetcher.mock.calls).toHaveLength(3);
    for (const [url, init] of fetcher.mock.calls) {
      expect(init).toMatchObject({ method: "POST", credentials: "include", cache: "no-store" });
      expect(url).not.toContain("private");
    }
    expect(JSON.parse(String(fetcher.mock.calls[1][1].body))).toEqual({
      token: "private-reset-token", newPassword: "another private password",
    });
  });

  it("sends request with x-user-id and x-persona-id headers", async () => {
    let capturedHeaders: Headers | undefined;
    let capturedUrl: string | undefined;

    global.fetch = vi.fn().mockImplementation(async (url, init) => {
      capturedUrl = String(url);
      capturedHeaders = new Headers(init?.headers);
      return new Response(JSON.stringify({ success: true, data: { status: "ok" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const res = await api.getBootstrap();
    expect(capturedUrl).toContain("/meta/bootstrap");
    expect(capturedHeaders?.get("x-user-id")).toBe("test-user-id");
    expect(capturedHeaders?.get("x-persona-id")).toBe("tenant");
    expect(capturedHeaders?.get("Content-Type")).toBe("application/json");
  });

  it("throws ApiError on non-200 responses with server message", async () => {
    global.fetch = vi.fn().mockImplementation(async () => {
      return new Response(
        JSON.stringify({
          success: false,
          error: "Trust Layer 2 verification required before applying",
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }
      );
    });

    await expect(
      api.submitApplication({ listingId: "listing-1", message: "Hello" })
    ).rejects.toThrow("Trust Layer 2 verification required before applying");
  });

  it("correctly switches persona and updates auth context", async () => {
    global.fetch = vi.fn().mockImplementation(async (_url, init) => {
      const body = JSON.parse(init.body);
      return new Response(
        JSON.stringify({
          success: true,
          user: {
            id: body.userId,
            personaId: "landlord",
            name: "Amaka Obi",
            identityVerified: true,
            landlordVerified: true,
            status: "active",
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    });

    const result = await api.switchPersona("user-amaka");
    expect(result.user.id).toBe("user-amaka");
    expect(result.user.personaId).toBe("landlord");
  });

  it("searches listings with serialised query parameters", async () => {
    let capturedUrl = "";

    global.fetch = vi.fn().mockImplementation(async (url) => {
      capturedUrl = String(url);
      return new Response(
        JSON.stringify({
          success: true,
          data: [],
          pagination: { page: 1, perPage: 12, total: 0, totalPages: 0 },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }
      );
    });

    await api.searchListings({
      intent: "rent",
      state: "lagos",
      propertyTypes: ["apartment", "duplex"],
      verifiedOnly: true,
    });

    expect(capturedUrl).toContain("intent=rent");
    expect(capturedUrl).toContain("state=lagos");
    expect(capturedUrl).toContain("propertyTypes=apartment%2Cduplex");
    expect(capturedUrl).toContain("verifiedOnly=true");
  });
});

