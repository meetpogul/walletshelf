import { LandingPage } from "@/features/landing/components/landing-page";
import { siteUrl } from "@/shared/constants/site";

import type { Metadata } from "next";

const DESCRIPTION =
  "Track spending, budgets, loans and subscriptions in a few taps. Works without a network, installs on phone and computer, and keeps your devices in step.";

export const metadata: Metadata = {
  title: { absolute: "Offline Expense Tracker & Budget App | Expense Manager" },
  description: DESCRIPTION,
  alternates: { canonical: "/" },
};

// Tells search engines this is an app, and what it costs.
const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "Expense Manager",
  description: DESCRIPTION,
  url: `${siteUrl()}/`,
  applicationCategory: "FinanceApplication",
  operatingSystem: "Any",
  offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        // Fixed text from this file; nothing from a visitor reaches it.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <LandingPage />
    </>
  );
}
