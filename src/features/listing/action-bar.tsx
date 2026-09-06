"use client";

import { HeartIcon } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ActionBarProps {
  listingTitle: string;
  isSaved: boolean;
  onApply: () => void;
  onSave: () => void;
}

/**
 * Purely presentational — both actions are callbacks so the page can wrap
 * them in the verification gate. There is deliberately no "Contact" here:
 * messaging a landlord only unlocks once they accept or respond to an
 * application (PRD AP-04), so applying is the one way in.
 */
export function ActionBar({
  listingTitle,
  isSaved,
  onApply,
  onSave,
}: ActionBarProps) {
  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        onClick={onApply}
        className="h-12 w-full rounded-full text-sm font-semibold tracking-normal normal-case"
      >
        Apply for this home
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onSave}
        aria-pressed={isSaved}
        aria-label={
          isSaved
            ? `Remove ${listingTitle} from saved homes`
            : `Save ${listingTitle}`
        }
        className="h-11 w-full gap-1.5 rounded-full border-border bg-card text-sm font-semibold tracking-normal text-ink normal-case hover:bg-paper-2"
      >
        <HeartIcon
          weight={isSaved ? "fill" : "regular"}
          className={cn("size-4", isSaved && "text-primary-600")}
        />
        {isSaved ? "Saved" : "Save"}
      </Button>
    </div>
  );
}
