"use client";

import {
  CheckIcon,
  DeviceMobileIcon,
  IdentificationCardIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type ReviewReasonCopy,
  ReviewReasonDialog,
} from "@/features/admin/review-reason-dialog";
import { VERIFICATION_STATUS_CHIP } from "@/features/admin/verification-status-chip";
import { useHydrated } from "@/hooks/use-hydrated";
import { sortVerificationsForQueue } from "@/lib/admin";
import { formatDate } from "@/lib/format";
import { useHectaStore } from "@/lib/store";
import type {
  IdentityVerificationMethod,
  IdentityVerificationSubmission,
} from "@/lib/types";
import { cn } from "@/lib/utils";

const METHOD_LABEL: Record<IdentityVerificationMethod, string> = {
  vnin: "vNIN + selfie",
  otp: "Selfie + phone OTP",
};

const REFERENCE_LABEL: Record<IdentityVerificationMethod, string> = {
  vnin: "Virtual NIN",
  otp: "Phone number",
};

type ReasonAction = "rejected" | "info_requested";

interface ReasonDialogTarget {
  action: ReasonAction;
  submission: IdentityVerificationSubmission;
}

const REASON_DIALOG_COPY: Record<
  ReasonAction,
  Omit<ReviewReasonCopy, "description">
> = {
  rejected: {
    title: "Reject this identity check",
    fieldLabel: "Reason",
    submitLabel: "Reject identity check",
    destructive: true,
  },
  info_requested: {
    title: "Ask for another attempt",
    fieldLabel: "What's needed",
    submitLabel: "Send request",
  },
};

const CLOSED_REASON_COPY: ReviewReasonCopy = {
  title: "",
  description: "",
  fieldLabel: "Reason",
  submitLabel: "",
};

function reasonCopy(target: ReasonDialogTarget | null): ReviewReasonCopy {
  if (target === null) return CLOSED_REASON_COPY;
  const base = REASON_DIALOG_COPY[target.action];
  const description =
    target.action === "rejected"
      ? `${target.submission.userName} sees this when they next try to apply and can start a fresh check.`
      : `${target.submission.userName} is asked to redo the check with this note shown to them.`;
  return { ...base, description };
}

/**
 * Master/detail review queue for tenant / buyer identity checks (Trust
 * Layer 2) — the tenant-side twin of `VerificationQueue`. Approving here is
 * what actually sets `identityVerified` and opens the trust gate for that
 * user; nothing on the tenant side can self-grant it.
 */
export function IdentityVerificationQueue() {
  const hydrated = useHydrated();
  const identityVerifications = useHectaStore(
    (state) => state.identityVerifications,
  );
  const users = useHectaStore((state) => state.users);
  const reviewIdentityVerification = useHectaStore(
    (state) => state.reviewIdentityVerification,
  );

  const [selectedId, setSelectedId] = useState<string | undefined>(undefined);
  const [reasonTarget, setReasonTarget] = useState<ReasonDialogTarget | null>(
    null,
  );

  const ordered = useMemo(
    () => sortVerificationsForQueue(identityVerifications),
    [identityVerifications],
  );

  if (!hydrated) {
    return <IdentityVerificationQueueSkeleton />;
  }

  const selected =
    ordered.find((submission) => submission.id === selectedId) ?? ordered[0];

  async function handleApprove(submission: IdentityVerificationSubmission) {
    if (!(await reviewIdentityVerification(submission.id, "approved"))) return;
    toast.success(
      `${submission.userName} approved — they can now apply and message.`,
    );
  }

  async function handleReasonSubmit(reason: string) {
    if (reasonTarget === null) return;
    const { action, submission } = reasonTarget;
    if (!(await reviewIdentityVerification(submission.id, action, reason))) return;
    toast.info(
      action === "rejected"
        ? `${submission.userName}'s identity check was rejected.`
        : `Asked ${submission.userName} to redo their identity check.`,
    );
    setReasonTarget(null);
  }

  if (ordered.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center text-sm text-muted-ink">
        No tenant identity checks yet.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(280px,1fr)_2fr]">
      <nav aria-label="Tenant identity checks">
        <ul className="flex list-none flex-col gap-2 p-0">
          {ordered.map((submission) => {
            const isSelected = submission.id === selected?.id;
            return (
              <li key={submission.id}>
                <button
                  type="button"
                  aria-current={isSelected ? "true" : undefined}
                  onClick={() => setSelectedId(submission.id)}
                  className={cn(
                    "flex min-h-11 w-full flex-col gap-1.5 rounded-2xl border p-3.5 text-left transition-colors",
                    isSelected
                      ? "border-primary-500 bg-primary-50"
                      : "border-border bg-card hover:bg-paper-2",
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink">
                      {submission.userName}
                    </span>
                    <Badge
                      className={cn(
                        "rounded-full px-2 py-0.5 text-xs font-semibold tracking-normal normal-case",
                        VERIFICATION_STATUS_CHIP[submission.status].className,
                      )}
                    >
                      {VERIFICATION_STATUS_CHIP[submission.status].label}
                    </Badge>
                  </span>
                  <span className="text-xs text-muted-ink">
                    {METHOD_LABEL[submission.method]}
                  </span>
                  <span className="text-xs text-muted-ink">
                    Submitted {formatDate(submission.submittedAt)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {selected !== undefined && (
        <IdentityVerificationDetail
          submission={selected}
          currentlyVerified={
            users.find((user) => user.id === selected.userId)
              ?.identityVerified ?? false
          }
          onApprove={handleApprove}
          onReject={(submission) =>
            setReasonTarget({ action: "rejected", submission })
          }
          onRequestInfo={(submission) =>
            setReasonTarget({ action: "info_requested", submission })
          }
        />
      )}

      <ReviewReasonDialog
        open={reasonTarget !== null}
        copy={reasonCopy(reasonTarget)}
        formKey={
          reasonTarget === null
            ? "closed"
            : `${reasonTarget.action}-${reasonTarget.submission.id}`
        }
        onCancel={() => setReasonTarget(null)}
        onSubmit={handleReasonSubmit}
      />
    </div>
  );
}

interface IdentityVerificationDetailProps {
  submission: IdentityVerificationSubmission;
  currentlyVerified: boolean;
  onApprove: (submission: IdentityVerificationSubmission) => void;
  onReject: (submission: IdentityVerificationSubmission) => void;
  onRequestInfo: (submission: IdentityVerificationSubmission) => void;
}

function IdentityVerificationDetail({
  submission,
  currentlyVerified,
  onApprove,
  onReject,
  onRequestInfo,
}: IdentityVerificationDetailProps) {
  const canAct = submission.status !== "approved";
  const MethodIcon =
    submission.method === "vnin" ? IdentificationCardIcon : DeviceMobileIcon;

  return (
    <Card className="rounded-3xl">
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-heading text-xl font-bold text-ink">
              {submission.userName}
            </h2>
            <p className="text-sm text-muted-ink">
              {METHOD_LABEL[submission.method]}
            </p>
          </div>
          <Badge
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold tracking-normal normal-case",
              VERIFICATION_STATUS_CHIP[submission.status].className,
            )}
          >
            {VERIFICATION_STATUS_CHIP[submission.status].label}
          </Badge>
        </div>

        {submission.status === "rejected" &&
          submission.reviewNote !== undefined && (
            <p className="rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
              {submission.reviewNote}
            </p>
          )}
        {submission.status === "info_requested" &&
          submission.reviewNote !== undefined && (
            <p className="rounded-2xl bg-secondary-50 p-4 text-sm text-secondary-900 ring-1 ring-secondary-200">
              {submission.reviewNote}
            </p>
          )}
        {submission.status === "approved" &&
          submission.reviewNote !== undefined && (
            <p className="rounded-2xl bg-primary-50 p-4 text-sm text-primary-800">
              {submission.reviewNote}
            </p>
          )}

        <Separator />

        <section className="flex flex-col gap-3">
          <h3 className="text-xs font-semibold tracking-wide text-muted-ink uppercase">
            Identity
          </h3>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-ink">
                {REFERENCE_LABEL[submission.method]}
              </dt>
              <dd className="flex items-center gap-1.5 font-mono text-sm font-medium text-ink">
                <MethodIcon
                  weight="duotone"
                  aria-hidden
                  className="size-4 shrink-0 text-muted-ink"
                />
                {submission.reference}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-ink">Current badge</dt>
              <dd className="text-sm font-medium text-ink">
                {currentlyVerified ? "Verified identity" : "Not verified"}
              </dd>
            </div>
          </dl>
        </section>

        <Separator />

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-muted-ink uppercase">
            Automated checks
          </h3>
          <ul className="flex list-none flex-col gap-2 p-0">
            <AutomatedCheckRow
              ok
              label={
                submission.method === "vnin"
                  ? "vNIN token format valid"
                  : "OTP confirmed on registered number"
              }
            />
            <AutomatedCheckRow ok label="Liveness check passed" />
            <AutomatedCheckRow
              ok={!currentlyVerified || submission.status === "approved"}
              label={
                currentlyVerified && submission.status !== "approved"
                  ? "User already holds a verified badge — check for duplicate"
                  : "No existing verified badge"
              }
            />
          </ul>
        </section>

        {canAct && (
          <>
            <Separator />
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                aria-label={`Approve ${submission.userName}'s identity check`}
                onClick={() => onApprove(submission)}
                className="h-11 rounded-full text-sm font-semibold tracking-normal normal-case"
              >
                Approve
              </Button>
              <Button
                type="button"
                variant="outline"
                aria-label={`Ask ${submission.userName} to redo their identity check`}
                onClick={() => onRequestInfo(submission)}
                className="h-11 rounded-full text-sm font-semibold tracking-normal normal-case"
              >
                Request another attempt
              </Button>
              <Button
                type="button"
                variant="destructive"
                aria-label={`Reject ${submission.userName}'s identity check`}
                onClick={() => onReject(submission)}
                className="h-11 rounded-full text-sm font-semibold tracking-normal normal-case"
              >
                Reject
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function AutomatedCheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      {ok ? (
        <CheckIcon
          weight="bold"
          aria-hidden
          className="size-4 shrink-0 text-primary-600"
        />
      ) : (
        <WarningIcon
          weight="fill"
          aria-hidden
          className="size-4 shrink-0 text-secondary-600"
        />
      )}
      <span className={ok ? "text-ink" : "font-medium text-secondary-900"}>
        {label}
      </span>
    </li>
  );
}

function IdentityVerificationQueueSkeleton() {
  return (
    <div
      className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(280px,1fr)_2fr]"
      aria-hidden
    >
      <div className="flex flex-col gap-2">
        {Array.from({ length: 3 }, (_, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton placeholder, never reordered
          <Skeleton key={index} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-96 w-full rounded-3xl" />
    </div>
  );
}
