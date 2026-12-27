import { LegalPage } from "@/features/landing/components/legal-page";

import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms",
  description: "The terms for using Expense Manager.",
  alternates: { canonical: "/terms" },
};

const SECTIONS = [
  {
    heading: "A free trial",
    points: [
      "The app is free to use while we find out whether people like it.",
      "It may change, be unavailable or stop. Download your data now and then so you keep a copy.",
    ],
  },
  {
    heading: "No guarantees",
    points: [
      "The app is provided as it is. Check important figures against your bank.",
      "It records what you enter. It does not give financial, tax or legal advice.",
      "As far as the law allows, we are not responsible for losses from using it or being unable to.",
    ],
  },
  {
    heading: "Your part",
    points: [
      "Keep your password private.",
      "Do not use the app to break the law, to attack it or to reach other people's data.",
      "You may stop using it and delete your account at any time.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      intro="By using Expense Manager you agree to these terms."
      sections={SECTIONS}
      title="Terms of use"
    />
  );
}
