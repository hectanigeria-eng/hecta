"use client";

import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { type ComponentProps, useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export const primaryAction =
  "h-11 rounded-full text-sm font-semibold tracking-normal normal-case";
export const textAction =
  "font-semibold text-primary-600 underline-offset-4 hover:underline";

export function AccountField({
  label,
  type = "text",
  hint,
  ...props
}: ComponentProps<"input"> & { label: string; hint?: string }) {
  const id = useId();
  const password = type === "password";
  const [shown, setShown] = useState(false);
  return (
    <div className="grid min-w-0 gap-2">
      <Label
        htmlFor={id}
        className="text-sm font-medium normal-case tracking-normal text-ink"
      >
        {label}
      </Label>
      <div className="relative">
        <Input
          {...props}
          id={id}
          type={password && shown ? "text" : type}
          aria-describedby={hint ? id + "-hint" : undefined}
          className={cn(
            "rounded-xl border-input bg-background px-3",
            password && "pr-12",
          )}
        />
        {password && (
          <button
            type="button"
            className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-xl text-muted-ink hover:text-ink"
            aria-label={(shown ? "Hide " : "Show ") + label.toLowerCase()}
            onClick={() => setShown(!shown)}
          >
            {shown ? (
              <EyeSlashIcon className="size-5" />
            ) : (
              <EyeIcon className="size-5" />
            )}
          </button>
        )}
      </div>
      {hint && (
        <p id={id + "-hint"} className="text-xs text-muted-ink">
          {hint}
        </p>
      )}
    </div>
  );
}

export function NewPasswordField() {
  return (
    <AccountField
      label="New password"
      name="password"
      type="password"
      required
      minLength={12}
      maxLength={128}
      autoComplete="new-password"
      hint="Use at least 12 characters."
    />
  );
}

export function formValue(form: FormData, field: string) {
  return String(form.get(field) ?? "");
}
