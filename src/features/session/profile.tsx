"use client";

import { CheckCircleIcon, DevicesIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { IntentProfileForm } from "@/features/apply/intent-profile-form";
import { useHydrated } from "@/hooks/use-hydrated";
import { useSession } from "@/hooks/use-session";
import { ApiError, api, type DeviceSession } from "@/lib/api";
import { useHectaStore } from "@/lib/store";
import type { User } from "@/lib/types";
import {
  AccountField,
  formValue,
  NewPasswordField,
  primaryAction,
  textAction,
} from "./account-fields";

const panel =
  "grid content-start gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm";
const heading = "font-heading text-xl font-bold";

function report(error: unknown) {
  toast.error(
    error instanceof ApiError
      ? error.message
      : "Something went wrong. Please try again.",
  );
}

function ContactDetails({ user }: { user: User }) {
  const update = useHectaStore((state) => state.updateProfile);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSaving(true);
    try {
      const saved = await update({
        name: formValue(data, "name").trim(),
        phone: formValue(data, "phone").replace(/[\s()-]/g, "") || null,
        city: formValue(data, "city").trim() || null,
      });
      if (saved) toast.success("Profile saved.");
    } finally {
      setSaving(false);
    }
  }

  async function resend() {
    if (!user.email) return;
    setSending(true);
    try {
      await api.resendVerification(user.email);
      toast.success("Check your email for the verification link.");
    } catch (error) {
      report(error);
    } finally {
      setSending(false);
    }
  }

  return (
    <form method="post" onSubmit={submit} className={panel}>
      <h2 className={heading}>Personal details</h2>
      <div className="grid gap-1 text-sm">
        <p className="break-all font-medium">{user.email}</p>
        {user.emailVerified ? (
          <p className="flex items-center gap-1 text-primary">
            <CheckCircleIcon weight="fill" /> Email verified
          </p>
        ) : (
          <button
            type="button"
            className={textAction + " justify-self-start"}
            disabled={sending}
            onClick={resend}
          >
            {sending ? "Sending…" : "Resend verification email"}
          </button>
        )}
      </div>
      <AccountField
        label="Full name"
        name="name"
        defaultValue={user.name}
        required
        minLength={2}
        maxLength={100}
        autoComplete="name"
      />
      <AccountField
        label="Phone number (optional)"
        type="tel"
        name="phone"
        defaultValue={user.phone}
        maxLength={24}
        autoComplete="tel"
        placeholder="08012345678"
      />
      <AccountField
        label="City (optional)"
        name="city"
        defaultValue={user.city}
        minLength={2}
        maxLength={100}
        autoComplete="address-level2"
      />
      <p className="text-sm text-muted-ink">
        Other users can see your name. Your email, phone number and city stay
        private.
      </p>
      <Button className={primaryAction} type="submit" disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}

function PasswordSettings({ onChanged }: { onChanged: () => void }) {
  const [changing, setChanging] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setChanging(true);
    try {
      await api.changePassword(
        formValue(data, "currentPassword"),
        formValue(data, "password"),
      );
      form.reset();
      onChanged();
      toast.success("Password changed. Other devices have been signed out.");
    } catch (error) {
      report(error);
    } finally {
      setChanging(false);
    }
  }
  return (
    <form method="post" onSubmit={submit} className={panel}>
      <h2 className={heading}>Change password</h2>
      <AccountField
        label="Current password"
        type="password"
        name="currentPassword"
        autoComplete="current-password"
        maxLength={128}
        required
      />
      <NewPasswordField />
      <p className="text-sm text-muted-ink">
        Changing your password signs you out on other devices.
      </p>
      <Button type="submit" className={primaryAction} disabled={changing}>
        {changing ? "Changing…" : "Change password"}
      </Button>
    </form>
  );
}

function deviceName(agent = "") {
  const platform = agent.match(
    /iPhone|iPad|Android|Windows|Macintosh|Linux/i,
  )?.[0];
  const browser = /Edg\//.test(agent)
    ? "Edge"
    : agent.match(/Firefox|Chrome|Safari/i)?.[0];
  return [browser, platform].filter(Boolean).join(" on ") || "Browser session";
}

function Devices({ retry }: { retry: () => void }) {
  const [sessions, setSessions] = useState<DeviceSession[]>();
  const [error, setError] = useState(false);
  const [removing, setRemoving] = useState("");
  useEffect(() => {
    let current = true;
    api
      .sessions()
      .then((rows) => {
        if (current) setSessions(rows);
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, []);

  async function revoke(id: string) {
    setRemoving(id);
    try {
      await api.revokeSession(id);
      setSessions((current) => current?.filter((session) => session.id !== id));
      toast.success("Device signed out.");
    } catch (error) {
      report(error);
    } finally {
      setRemoving("");
    }
  }
  return (
    <section className={panel}>
      <h2 className={heading + " flex items-center gap-2"}>
        <DevicesIcon aria-hidden /> Signed-in devices
      </h2>
      {error ? (
        <button type="button" className={textAction} onClick={retry}>
          Retry loading devices
        </button>
      ) : !sessions ? (
        <Skeleton className="h-14 rounded-xl" />
      ) : (
        <ul className="divide-y divide-border">
          {sessions.map((device) => (
            <li
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm first:pt-0 last:pb-0"
              key={device.id}
            >
              <div>
                <p className="font-semibold">{deviceName(device.userAgent)}</p>
                <p className="text-xs text-muted-ink">
                  Signed in{" "}
                  {new Date(device.createdAt).toLocaleString("en-NG", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
              {device.current ? (
                <span className="text-xs font-semibold text-primary">
                  This device
                </span>
              ) : (
                <button
                  type="button"
                  className={textAction}
                  disabled={!!removing}
                  onClick={() => revoke(device.id)}
                >
                  Sign out
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Profile() {
  const ready = useHydrated();
  const { user } = useSession();
  const signedIn = useHectaStore((state) => state.signedIn);
  const [version, setVersion] = useState(0);
  const refreshDevices = () => setVersion((value) => value + 1);
  if (!ready)
    return <Skeleton className="mx-auto my-12 h-72 max-w-md rounded-3xl" />;
  if (!signedIn) {
    return (
      <section className="mx-auto grid max-w-md gap-5 px-6 py-16 text-center">
        <h1 className="font-heading text-2xl font-bold">
          Sign in to manage your profile
        </h1>
        <Button className={primaryAction} asChild>
          <Link href="/login?next=/profile">Sign in</Link>
        </Button>
        <Link className={textAction} href="/register">
          Create account
        </Link>
      </section>
    );
  }
  return (
    <div
      key={user.id}
      className="mx-auto max-w-4xl px-4 py-8 text-ink sm:py-12"
    >
      <p className="text-sm font-medium capitalize text-primary">
        {user.personaId} account
      </p>
      <h1 className="mt-1 mb-7 font-heading text-3xl font-bold tracking-tight">
        Your profile
      </h1>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="grid min-w-0 content-start gap-6">
          <ContactDetails user={user} />
          {user.personaId === "tenant" && (
            <section className={panel}>
              <h2 className={heading}>Application preferences</h2>
              <IntentProfileForm
                defaultValues={user.intentProfile}
                onSaved={() => toast.success("Preferences saved.")}
              />
            </section>
          )}
        </div>
        <div className="grid min-w-0 content-start gap-6">
          {user.personaId === "tenant" && !user.identityVerified && (
            <Link className={textAction} href="/verify?next=/profile">
              Review your identity verification
            </Link>
          )}
          {user.personaId === "landlord" && (
            <Link className={textAction} href="/dashboard">
              Go to landlord dashboard
            </Link>
          )}
          <PasswordSettings onChanged={refreshDevices} />
          <Devices key={version} retry={refreshDevices} />
        </div>
      </div>
    </div>
  );
}
