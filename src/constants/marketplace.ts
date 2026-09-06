import type { PaymentPlan, PropertyType, Timeline } from "@/lib/types";

export const DAILY_APPLICATION_LIMIT = 5;
export const MONTHLY_APPLICATION_LIMIT = 30;
export const AUTO_SUSPEND_REPORT_COUNT = 3;
export const RECONFIRM_INTERVAL_DAYS = 60;
export const RECONFIRM_GRACE_DAYS = 7;
export const RESULTS_PER_PAGE = 12;
export const SUSPICIOUS_PRICE_HIGH_RATIO = 1.6;
export const SUSPICIOUS_PRICE_LOW_RATIO = 0.4;
export const MIN_COMPARABLES_FOR_PRICE_CHECK = 3;
export const MIN_LISTING_IMAGES = 4;
export const DESCRIPTION_MIN_CHARS = 50;
export const DESCRIPTION_MAX_CHARS = 2000;

// Weights feeding `qualificationScore` (0–100 total): how many points an
// applicant earns for each factor of their `IntentProfile`. Timeline matters
// most (max 60), then payment method (max 40). Budget was dropped from the
// intent profile after user feedback — the listing already states its full
// move-in cost, so asking for a budget range added friction without signal.
export const QUALIFICATION_TIMELINE_SCORE: Record<Timeline, number> = {
  immediate: 60,
  within_1_month: 45,
  "1_3_months": 22,
  exploring: 8,
};
export const QUALIFICATION_PAYMENT_SCORE: Record<PaymentPlan, number> = {
  full: 40,
  mortgage: 24,
  instalments: 16,
};

// Tier cutoffs for the 0–100 `qualificationScore` scale, used to label an
// application "Strong"/"Medium"/"Low" match in the landlord's applications
// inbox.
export const STRONG_MATCH_THRESHOLD = 70;
export const MEDIUM_MATCH_THRESHOLD = 40;

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  house: "House",
  apartment: "Apartment / Flat",
  duplex: "Duplex",
  bungalow: "Bungalow",
  terrace: "Terrace",
  self_contain: "Self-contain",
  mini_flat: "Mini-flat",
  studio: "Studio",
  land: "Land",
  commercial: "Commercial",
};

export const AMENITY_OPTIONS = [
  "Generator",
  "Parking",
  "Security",
  "Gym",
  "Pool",
  "Borehole",
  "POP ceiling",
  "Fitted kitchen",
  "Wardrobe",
  "Air conditioning",
  "Elevator",
  "Estate/gated",
] as const;
