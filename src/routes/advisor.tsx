import { createFileRoute, Link } from "@tanstack/react-router";
import { AdvisorChat } from "@/components/advisor/AdvisorChat";
import { breadcrumbSchema } from "../lib/seo";

export const Route = createFileRoute("/advisor")({
  head: () => ({
    meta: [
      { title: "Revlyn Advisor | Free AI help for HubSpot and RevOps" },
      { name: "description", content: "Ask the Revlyn Advisor about HubSpot setup, CRM data, pipelines, automation and reporting, and get practical answers in seconds." },
      { property: "og:title", content: "Revlyn Advisor | AI help for HubSpot and RevOps" },
      { property: "og:description", content: "Practical answers to your HubSpot, CRM and RevOps questions, any time." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://revlyn.io/advisor" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: "https://revlyn.io/og-image.png" },
      { name: "twitter:image", content: "https://revlyn.io/og-image.png" },
      { "script:ld+json": breadcrumbSchema([{ name: "Revlyn Advisor", path: "/advisor" }]) },
    ],
    links: [{ rel: "canonical", href: "https://revlyn.io/advisor" }],
  }),
  component: AdvisorPage,
});

function AdvisorPage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-5 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:items-start lg:py-24">
      <div className="lg:sticky lg:top-28">
        <h1 className="font-display text-5xl font-bold leading-[1.02] tracking-[-0.03em] sm:text-6xl">
          Ask anything about your <span className="text-brand">HubSpot.</span>
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-ink/70">
          The Revlyn Advisor answers CRM, RevOps, automation and reporting questions the way our team would: practical steps first, no fluff.
        </p>
        <ul className="mt-8 space-y-3 text-ink/70">
          <li>Cleaning up duplicate or inconsistent data</li>
          <li>Designing pipelines and deal stages</li>
          <li>Choosing what to automate first</li>
          <li>Building reports your leadership trusts</li>
        </ul>
        <p className="mt-8 text-sm text-ink/55">
          Prefer a full review? Try <Link to="/hubiq" className="font-bold text-brand">HubIQ, the free audit</Link>.
        </p>
      </div>
      <AdvisorChat variant="page" />
    </main>
  );
}
