import { LegalPage } from "@/features/landing/components/legal-page";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What WalletShelf stores about you, where, and your choices.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    heading: "What is stored",
    points: [
      "Your email address, and your name if you give it or sign in with Google.",
      "Your password, kept by our sign-in provider in scrambled form. We cannot read it.",
      "The records you enter: accounts, transactions, budgets, loans and the rest.",
      "Messages you send from Settings.",
      "If you turn on phone alerts, an identifier for your device so alerts can reach it.",
    ],
  },
  {
    heading: "Where it is kept",
    points: [
      "The database and sign-in are run by Supabase; the website by Vercel. Both keep technical logs, such as IP addresses.",
      "Phone alerts are delivered through Google Firebase. Google sign-in is run by Google.",
      "When something breaks, an error report goes to Sentry: what failed and where in the app. Names, emails, amounts and request contents are removed before it is sent, as far as they can be recognised.",
      "Currency conversion asks an exchange-rate service for rates. Nothing about you is sent to it.",
      "A copy of your records is saved in your browser so the app works offline. Logging out on that device removes it.",
    ],
  },
  {
    heading: "Who can see it",
    points: [
      "Each account can read only its own records.",
      "The person who runs this app has administrative access to the database.",
      "We do not sell your data, show adverts or use tracking tools.",
    ],
  },
  {
    heading: "Your choices",
    points: [
      "Download your data at any time from Settings.",
      "Delete your account from Settings. Your records are removed from the database; copies in our providers' logs or backups expire on their own schedules.",
      "Cookies are used to keep you signed in and, for a week, to remember your answer about opening or installing the app.",
      "Questions go through the message box in Settings.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      intro="WalletShelf is a personal money tracker. This page says what it keeps and why: only to run the app for you."
      sections={SECTIONS}
      title="Privacy"
    />
  );
}
