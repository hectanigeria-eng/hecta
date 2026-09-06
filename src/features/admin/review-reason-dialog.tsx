"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useId } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/features/dashboard/new-listing/field-error";

const REASON_MIN_LENGTH = 10;

const reasonSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(REASON_MIN_LENGTH, `Enter at least ${REASON_MIN_LENGTH} characters.`),
});
type ReasonValues = z.infer<typeof reasonSchema>;

export interface ReviewReasonCopy {
  title: string;
  description: string;
  /** Label above the textarea, e.g. "Reason" or "Note". */
  fieldLabel: string;
  submitLabel: string;
  /** Renders the submit button in the destructive style (reject / suspend). */
  destructive?: boolean;
}

export interface ReviewReasonDialogProps {
  open: boolean;
  copy: ReviewReasonCopy;
  /**
   * Changes whenever the dialog is opened for a different subject, so the
   * form remounts with an empty field instead of carrying a stale draft.
   */
  formKey: string;
  onCancel: () => void;
  onSubmit: (reason: string) => void;
}

/**
 * The one admin "give a reason" dialog — used for rejecting / requesting
 * info on verifications, resolving reports, and suspending users. Every
 * admin decision that a person will later read is forced through the same
 * minimum-length note, so nothing gets closed without a reason on record.
 */
export function ReviewReasonDialog({
  open,
  copy,
  formKey,
  onCancel,
  onSubmit,
}: ReviewReasonDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <DialogContent>
        {open && (
          <ReviewReasonForm
            key={formKey}
            copy={copy}
            onCancel={onCancel}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function ReviewReasonForm({
  copy,
  onCancel,
  onSubmit,
}: Omit<ReviewReasonDialogProps, "open" | "formKey">) {
  const fieldId = useId();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReasonValues>({
    resolver: zodResolver(reasonSchema),
    defaultValues: { reason: "" },
  });

  return (
    <form
      onSubmit={handleSubmit((values) => onSubmit(values.reason))}
      noValidate
      className="flex flex-col gap-5"
    >
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
      </DialogHeader>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${fieldId}-reason`}>{copy.fieldLabel}</Label>
        <Textarea
          id={`${fieldId}-reason`}
          rows={4}
          aria-invalid={errors.reason !== undefined}
          aria-describedby={
            errors.reason === undefined ? undefined : `${fieldId}-reason-error`
          }
          {...register("reason")}
        />
        <FieldError
          id={`${fieldId}-reason-error`}
          message={errors.reason?.message}
        />
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-11 rounded-full text-sm font-semibold tracking-normal normal-case"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant={copy.destructive ? "destructive" : "default"}
          className="h-11 rounded-full text-sm font-semibold tracking-normal normal-case"
        >
          {copy.submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}
