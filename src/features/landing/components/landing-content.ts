import {
  BellIcon,
  ChartPieIcon,
  LandmarkIcon,
  SmartphoneIcon,
  WifiOffIcon,
  ZapIcon,
} from "lucide-react";

export const SECTIONS = [
  { id: "how", label: "How it works" },
  { id: "features", label: "Features" },
  { id: "offline", label: "Offline" },
  { id: "questions", label: "Questions" },
];

export const PROMISES = [
  "Installs on phone and computer",
  "Adds entries with no network",
  "Keeps your devices in step",
];

export const STEPS = [
  {
    title: "Set up your accounts",
    text: "Cash, bank, cards and wallets, each with its own balance.",
  },
  {
    title: "Record as you spend",
    text: "Type the amount, pick the account and a category, and save.",
  },
  {
    title: "See your month",
    text: "What came in, what went out, what is left and where it went.",
  },
];

export const FEATURES = [
  {
    icon: ZapIcon,
    title: "Add in seconds",
    text: "A number pad built for amounts, then one tap for the category.",
  },
  {
    icon: WifiOffIcon,
    title: "Works without a network",
    text: "Entries are saved on your device and sync when you are back online.",
  },
  {
    icon: SmartphoneIcon,
    title: "Phone and computer",
    text: "Sign in on both and see the same records.",
  },
  {
    icon: ChartPieIcon,
    title: "See where it goes",
    text: "Spending by category, budgets and monthly trends.",
  },
  {
    icon: LandmarkIcon,
    title: "Loans and debts",
    text: "Track EMIs, money lent or borrowed, and subscriptions.",
  },
  {
    icon: BellIcon,
    title: "Reminders",
    text: "Know which payments are coming up before they are due.",
  },
];

export const QUESTIONS = [
  {
    question: "Does it work without a network?",
    answer:
      "Yes, once you have signed in and opened the app while online. Entries you add offline are kept on your device and sent when the network returns.",
  },
  {
    question: "Can I use it on my phone and my computer?",
    answer:
      "Yes. Sign in with the same account on both and they share the same records.",
  },
  {
    question: "How do I install it?",
    answer:
      "Press Install app. Your browser adds it to your home screen or apps list, with no app store needed.",
  },
  {
    question: "Who can see my records?",
    answer: "Each account can only read its own records.",
  },
];
