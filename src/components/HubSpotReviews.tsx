import { ArrowUpRight, Star } from "lucide-react";
import { HUBSPOT_PROFILE_URL } from "../lib/seo";

// From Revlyn's profile in HubSpot's partner directory, checked December 2026.
// Update both numbers when new reviews come in.
const RATING = "5.0";
const REVIEWS = 17;

export function HubSpotReviews({ className = "" }: { className?: string }) {
  return (
    <a href={HUBSPOT_PROFILE_URL} target="_blank" rel="noopener noreferrer" className={`inline-flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border-2 border-ink/10 bg-background px-5 py-3 font-bold transition-colors hover:border-brand ${className}`}>
      <span aria-hidden="true" className="flex text-sun">{[0, 1, 2, 3, 4].map((i) => <Star key={i} size={18} fill="currentColor" />)}</span>
      <span>{RATING} from {REVIEWS} reviews in HubSpot&rsquo;s partner directory</span>
      <ArrowUpRight size={16} aria-hidden="true" />
    </a>
  );
}
