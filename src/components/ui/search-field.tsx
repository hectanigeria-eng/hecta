"use client";

import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useId } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface SearchFieldProps {
  /** Accessible name — rendered visually hidden. */
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * A rounded search box with a leading magnifier, sized to sit on the same
 * row as `FilterPillSelect` pills. Debouncing is the caller's job (see
 * `useDebouncedValue`) so the field itself always feels instant.
 */
export function SearchField({
  label,
  value,
  onValueChange,
  placeholder,
  className,
}: SearchFieldProps) {
  const id = useId();
  return (
    <div className={cn("relative min-w-0", className)}>
      <Label htmlFor={id} className="sr-only">
        {label}
      </Label>
      <MagnifyingGlassIcon
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-ink"
      />
      <Input
        id={id}
        type="search"
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        className="h-11 rounded-full border-border bg-card pl-11 text-sm"
      />
    </div>
  );
}
