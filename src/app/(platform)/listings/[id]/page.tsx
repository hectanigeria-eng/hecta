import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locationLabel } from "@/constants/locations";
import { ListingDetail } from "@/features/listing/listing-detail";
import { formatNaira, pricePeriodLabel } from "@/lib/format";
import { api, ApiError } from "@/lib/api";
import type { Listing } from "@/lib/types";

const MAX_TITLE_LENGTH = 60;
const MAX_DESCRIPTION_LENGTH = 160;
const TITLE_SUFFIX = " — Hecta";
const ELLIPSIS = "…";

// Drafts and owner previews are resolved by the account-scoped client store.
const LISTING_ID = /^(?:listing-\d+|[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i;

async function publicListing(id: string): Promise<Listing | undefined> {
  if (!LISTING_ID.test(id)) return undefined;
  try {
    return (await api.getListingById(id)).listing;
  } catch (error) {
    if (error instanceof ApiError) return undefined;
    throw error;
  }
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - ELLIPSIS.length).trimEnd()}${ELLIPSIS}`;
}

interface ListingPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({
  params,
}: ListingPageProps): Promise<Metadata> {
  const { id } = await params;
  const listing = await publicListing(id);

  if (listing === undefined) {
    return {
      title: LISTING_ID.test(id)
        ? "Home details — Hecta"
        : "Listing not found — Hecta",
      description:
        "Browse verified homes to rent or buy across Nigeria, with every upfront cost shown before you apply.",
      robots: { index: false },
    };
  }

  const place = locationLabel(
    listing.location.state,
    listing.location.cityLga,
    listing.location.area,
  );
  const priceLine = `${formatNaira(listing.price)}${pricePeriodLabel(listing.pricePeriod)}`;
  const costWords =
    listing.intent === "buy"
      ? "purchase price, agency and legal fees"
      : "rent, agency, legal and caution fees";
  const description = `${priceLine} in ${place}. See the full move-in cost — ${costWords} — upfront before you apply.`;

  return {
    title: `${truncate(listing.title, MAX_TITLE_LENGTH - TITLE_SUFFIX.length)}${TITLE_SUFFIX}`,
    description: truncate(description, MAX_DESCRIPTION_LENGTH),
    alternates: { canonical: `/listings/${listing.id}` },
    openGraph: {
      title: listing.title,
      description: truncate(description, MAX_DESCRIPTION_LENGTH),
      type: "article",
      images: [{ url: listing.images[0], alt: `${listing.title} in ${place}` }],
    },
  };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { id } = await params;

  if (!LISTING_ID.test(id)) {
    notFound();
  }

  return <ListingDetail id={id} />;
}
