"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useHectaStore } from "@/lib/store";
import type { IntentProfile, PaymentPlan, Timeline } from "@/lib/types";
import { cn } from "@/lib/utils";

interface TimelineOption {
  value: Timeline;
  label: string;
  description: string;
}

const TIMELINE_OPTIONS: readonly TimelineOption[] = [
  {
    value: "immediate",
    label: "Immediate",
    description: "Ready to move right away",
  },
  {
    value: "within_1_month",
    label: "Within 1 month",
    description: "Moving in the next few weeks",
  },
  {
    value: "1_3_months",
    label: "1–3 months",
    description: "Planning ahead for a home",
  },
  {
    value: "exploring",
    label: "Just exploring",
    description: "No fixed move-in date yet",
  },
];

interface PaymentPlanOption {
  value: PaymentPlan;
  label: string;
}

const PAYMENT_PLAN_OPTIONS: readonly PaymentPlanOption[] = [
  { value: "full", label: "Full payment" },
  { value: "mortgage", label: "Mortgage" },
  { value: "instalments", label: "Instalments" },
];

interface IntentProfileFormValues {
  timeline: Timeline;
  paymentPlan: PaymentPlan;
}

const intentProfileSchema = z.object({
  timeline: z.enum(["immediate", "within_1_month", "1_3_months", "exploring"]),
  paymentPlan: z.enum(["full", "mortgage", "instalments"]),
});

interface IntentProfileFormProps {
  /** Pre-fills the form when the seeker is editing an existing profile. */
  defaultValues?: IntentProfile;
  /** Called after the profile has been persisted via `setIntentProfile`. */
  onSaved: (profile: IntentProfile) => void;
}

/**
 * Collects the seeker's move timeline and payment plan — the signal a
 * landlord uses to triage their inbox. Cheap for the seeker (under a
 * minute), so every field is a tap, not free text. Budget was deliberately
 * dropped: the listing already states its full move-in cost.
 */
export function IntentProfileForm({
  defaultValues,
  onSaved,
}: IntentProfileFormProps) {
  const setIntentProfile = useHectaStore((state) => state.setIntentProfile);

  const { control, handleSubmit } = useForm<IntentProfileFormValues>({
    resolver: zodResolver(intentProfileSchema),
    defaultValues: {
      timeline: defaultValues?.timeline ?? "within_1_month",
      paymentPlan: defaultValues?.paymentPlan ?? "full",
    },
  });

  async function onSubmit(values: IntentProfileFormValues) {
    const profile: IntentProfile = {
      timeline: values.timeline,
      paymentPlan: values.paymentPlan,
    };
    if (!(await setIntentProfile(profile))) return;
    onSaved(profile);
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-6"
    >
      <Controller
        control={control}
        name="timeline"
        render={({ field }) => (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-semibold tracking-wide text-ink uppercase">
              When are you looking to move?
            </legend>
            <RadioGroup
              value={field.value}
              // Safe: every value RadioGroupItem can emit here comes from
              // TIMELINE_OPTIONS, which enumerates exactly the Timeline union.
              onValueChange={(value) => field.onChange(value as Timeline)}
            >
              {TIMELINE_OPTIONS.map((option) => {
                const optionId = `intent-timeline-${option.value}`;
                const isActive = field.value === option.value;
                return (
                  <label
                    key={option.value}
                    htmlFor={optionId}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-start gap-3 rounded-2xl border p-3.5 transition-colors",
                      isActive
                        ? "border-primary-500 bg-primary-50"
                        : "border-border bg-card hover:bg-paper-2",
                    )}
                  >
                    <RadioGroupItem
                      value={option.value}
                      id={optionId}
                      className="mt-0.5"
                    />
                    <span className="flex flex-col gap-0.5 normal-case">
                      <span className="text-sm font-semibold text-ink">
                        {option.label}
                      </span>
                      <span className="text-xs text-muted-ink">
                        {option.description}
                      </span>
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          </fieldset>
        )}
      />

      <Controller
        control={control}
        name="paymentPlan"
        render={({ field }) => (
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-xs font-semibold tracking-wide text-ink uppercase">
              How will you pay?
            </legend>
            <RadioGroup
              value={field.value}
              // Safe: every value here comes from PAYMENT_PLAN_OPTIONS, which
              // enumerates exactly the PaymentPlan union.
              onValueChange={(value) => field.onChange(value as PaymentPlan)}
              className="grid-cols-3"
            >
              {PAYMENT_PLAN_OPTIONS.map((option) => {
                const optionId = `intent-payment-${option.value}`;
                const isActive = field.value === option.value;
                return (
                  <label
                    key={option.value}
                    htmlFor={optionId}
                    className={cn(
                      "flex min-h-11 cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center transition-colors",
                      isActive
                        ? "border-primary-500 bg-primary-50"
                        : "border-border bg-card hover:bg-paper-2",
                    )}
                  >
                    <RadioGroupItem value={option.value} id={optionId} />
                    <span className="text-xs font-semibold text-ink normal-case">
                      {option.label}
                    </span>
                  </label>
                );
              })}
            </RadioGroup>
          </fieldset>
        )}
      />

      <Button
        type="submit"
        className="h-11 w-full rounded-full text-sm font-semibold tracking-normal normal-case"
      >
        Save profile
      </Button>
    </form>
  );
}
