"use client";

import { BuildingsIcon, HouseLineIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSession } from "@/hooks/use-session";
import { ApiError, api } from "@/lib/api";
import { parseNextPath } from "@/lib/safe-redirect";
import { leaveDemo, useHectaStore } from "@/lib/store";
import {
  AccountField,
  formValue,
  NewPasswordField,
  primaryAction,
  textAction,
} from "./account-fields";

const copy = {
  login: ["Welcome back", "Sign in to your Hecta account.", "Sign in"],
  register: [
    "Create your account",
    "Choose how you’ll use Hecta.",
    "Create account",
  ],
  "forgot-password": [
    "Forgot your password?",
    "Enter your account email to request a reset link.",
    "Send reset link",
  ],
  "reset-password": [
    "Choose a new password",
    "This will sign you out on all devices.",
    "Reset password",
  ],
  "verify-email": [
    "Confirm your email",
    "Confirm that this email address belongs to you.",
    "Verify email",
  ],
} as const;

function RoleChoice() {
  return (
    <fieldset className="grid grid-cols-2 gap-3">
      <legend className="sr-only">Account type</legend>
      {(
        [
          ["tenant", "Tenant", "Find a home", HouseLineIcon],
          ["landlord", "Landlord", "List a property", BuildingsIcon],
        ] as const
      ).map(([role, title, caption, Icon]) => (
        <label
          key={role}
          className="relative flex cursor-pointer flex-col gap-1 rounded-2xl border border-border p-4 has-checked:border-primary has-checked:bg-primary-50 has-focus-visible:ring-2 has-focus-visible:ring-primary"
        >
          <input
            type="radio"
            name="role"
            value={role}
            defaultChecked={role === "tenant"}
            className="absolute top-4 right-4 size-4 accent-primary"
          />
          <Icon className="mb-1 size-6 text-primary" aria-hidden />
          <span className="text-sm font-semibold">{title}</span>
          <span className="text-xs text-muted-ink">{caption}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function AccountForm({ mode }: { mode: keyof typeof copy }) {
  const params = useSearchParams();
  const { user } = useSession();
  const signedIn = useHectaStore((state) => state.signedIn);
  const ready = useHydrated();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verifyAddress, setVerifyAddress] = useState("");
  const login = mode === "login";
  const register = mode === "register";
  const alreadySignedIn = signedIn && (login || register);
  const [title, description, button] = copy[mode];
  const next = params.has("next")
    ? parseNextPath(params.get("next"))
    : undefined;
  const query = next ? `?next=${encodeURIComponent(next)}` : "";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = formValue(form, "email").trim();
    const password = formValue(form, "password");
    setError("");
    setBusy(true);
    try {
      if (verifyAddress) {
        await api.resendVerification(verifyAddress);
        setNotice("Check your email for a new verification link.");
        return;
      }
      if (login || register) {
        const result = login
          ? await api.login(email, password)
          : await api.register({
              email,
              password,
              name: formValue(form, "name").trim(),
              personaId:
                formValue(form, "role") === "landlord" ? "landlord" : "tenant",
            });
        if (result.needsVerification) {
          setVerifyAddress(email);
          setNotice(
            "Check your email to verify your account before you sign in.",
          );
          return;
        }
        leaveDemo();
        const home =
          result.user.personaId === "landlord"
            ? "/dashboard"
            : result.user.personaId === "admin"
              ? "/admin"
              : "/search";
        window.location.replace(next ?? home);
        return;
      }
      if (mode === "forgot-password") {
        const result = await api.forgotPassword(email);
        setNotice(result.message ?? "Check your email for a reset link.");
        return;
      }
      const token = new URLSearchParams(window.location.hash.slice(1)).get(
        "token",
      );
      if (!token) {
        setError("Open the full link in your email to continue.");
        return;
      }
      if (mode === "reset-password") {
        await api.resetPassword(token, password);
        leaveDemo();
        await useHectaStore.getState().syncWithBackend();
        setNotice(
          "Your password has been reset. Sign in with your new password.",
        );
      } else {
        await api.verifyEmail(token);
        setNotice("You can now use this address to sign in.");
        await useHectaStore.getState().syncWithBackend();
      }
      window.history.replaceState(null, "", window.location.pathname);
    } catch (e) {
      setError(
        e instanceof ApiError
          ? e.message
          : "Unable to continue. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-[30rem] px-4 py-8 text-ink sm:py-14">
      <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          {alreadySignedIn
            ? "Your account"
            : notice
              ? mode === "verify-email"
                ? "Email verified"
                : mode === "reset-password"
                  ? "Password reset"
                  : "Check your email"
              : title}
        </h1>
        {alreadySignedIn ? (
          <div className="mt-5 grid gap-4">
            <p className="break-words text-sm">
              Signed in as {user.email ?? user.name}
            </p>
            <Button asChild className={primaryAction}>
              <Link href="/profile">Open profile</Link>
            </Button>
          </div>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted-ink" aria-live="polite">
              {notice || description}
            </p>
            <form method="post" onSubmit={submit} className="mt-6 grid gap-5">
              {!notice && (
                <>
                  {register && (
                    <>
                      <RoleChoice />
                      <AccountField
                        label="Full name"
                        name="name"
                        autoComplete="name"
                        required
                        minLength={2}
                        maxLength={100}
                      />
                    </>
                  )}
                  {(login || register || mode === "forgot-password") && (
                    <AccountField
                      label="Email address"
                      name="email"
                      type="email"
                      required
                      maxLength={254}
                      autoComplete="email"
                    />
                  )}
                  {login && (
                    <div className="grid gap-2">
                      <AccountField
                        label="Password"
                        name="password"
                        type="password"
                        autoComplete="current-password"
                        maxLength={128}
                        required
                      />
                      <Link
                        href="/forgot-password"
                        className={textAction + " justify-self-end text-sm"}
                      >
                        Forgot password?
                      </Link>
                    </div>
                  )}
                  {(register || mode === "reset-password") && (
                    <NewPasswordField />
                  )}
                </>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {(!notice || verifyAddress) && (
                <Button
                  type="submit"
                  className={primaryAction}
                  disabled={!ready || busy}
                >
                  {busy
                    ? "Please wait…"
                    : verifyAddress
                      ? "Resend verification link"
                      : button}
                </Button>
              )}
            </form>
            <div className="mt-5 text-center text-sm text-muted-ink">
              {notice && mode === "verify-email" && signedIn ? (
                <Link className={textAction} href="/profile">
                  View profile
                </Link>
              ) : login && notice ? (
                <button
                  type="button"
                  className={textAction}
                  disabled={busy}
                  onClick={() => {
                    setVerifyAddress("");
                    setNotice("");
                    setError("");
                  }}
                >
                  Back to sign in
                </button>
              ) : login ? (
                <>
                  New to Hecta?{" "}
                  <Link className={textAction} href={"/register" + query}>
                    Create account
                  </Link>
                </>
              ) : (
                <Link className={textAction} href={"/login" + query}>
                  Back to sign in
                </Link>
              )}
              {error && mode === "reset-password" && (
                <Link
                  className={textAction + " mt-3 block"}
                  href="/forgot-password"
                >
                  Request a new link
                </Link>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
