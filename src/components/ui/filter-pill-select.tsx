"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface FilterPillOption<T extends string> {
  value: T;
  label: string;
}

export interface FilterPillSelectProps<T extends string> {
  /** Accessible name — rendered visually hidden, the pill shows the value. */
  label: string;
  value: T;
  options: readonly FilterPillOption<T>[];
  onValueChange: (value: T) => void;
  /**
   * Fills the pill in the primary colour, matching the search page's
   * "Verified only" pill, so a narrowed filter is visible at a glance.
   * Defaults to "anything but the first option is active".
   */
  active?: boolean;
  className?: string;
}

/**
 * Narrows a free-form `<Select>` string back to one of the option values,
 * falling back to the first (the default) option — so a stray value can
 * never leak an untyped string into filter state.
 */
function toOption<T extends string>(
  options: readonly FilterPillOption<T>[],
  value: string,
): T {
  return (
    options.find((option) => option.value === value)?.value ?? options[0].value
  );
}

/**
 * A `<Select>` styled as the same rounded filter pill the search page's
 * quick filters use (padded, bordered, filled when active), so every
 * filter toolbar in the dashboard and admin reads like the marketplace.
 */
export function FilterPillSelect<T extends string>({
  label,
  value,
  options,
  onValueChange,
  active,
  className,
}: FilterPillSelectProps<T>) {
  const id = useId();
  const isActive = active ?? value !== options[0].value;

  return (
    <>
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <Select
        value={value}
        onValueChange={(next) => onValueChange(toOption(options, next))}
      >
        <SelectTrigger
          id={id}
          aria-label={label}
          className={cn(
            "h-11 w-fit shrink-0 gap-1.5 rounded-full border px-4 text-sm font-medium tracking-normal normal-case transition-colors",
            isActive
              ? "border-primary-500 bg-primary-500 text-primary-foreground hover:bg-primary-600 data-[state=open]:bg-primary-600 [&_svg]:text-primary-foreground"
              : "border-border bg-card text-ink hover:bg-paper-2 [&_svg]:text-ink",
            className,
          )}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}
