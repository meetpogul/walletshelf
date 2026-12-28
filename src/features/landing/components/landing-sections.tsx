import {
  ArrowRightIcon,
  ChevronDownIcon,
  CloudUploadIcon,
  HardDriveDownloadIcon,
  PencilLineIcon,
} from "lucide-react";

import { LandingActions } from "@/features/landing/components/landing-actions";
import {
  FEATURES,
  QUESTIONS,
  STEPS,
} from "@/features/landing/components/landing-content";

const OFFLINE_STEPS = [
  { icon: PencilLineIcon, title: "You add an expense", note: "No signal" },
  {
    icon: HardDriveDownloadIcon,
    title: "It is kept on your device",
    note: "Visible straight away",
  },
  {
    icon: CloudUploadIcon,
    title: "It syncs by itself",
    note: "When the network returns",
  },
];

function Heading({ id, title, text }: Record<"id" | "title" | "text", string>) {
  return (
    <div className="landing-reveal mx-auto flex max-w-xl flex-col gap-2 text-center">
      <h2 className="text-3xl font-bold tracking-tight text-balance" id={id}>
        {title}
      </h2>
      <p className="text-muted-foreground text-pretty">{text}</p>
    </div>
  );
}

const SECTION =
  "mx-auto flex w-full max-w-6xl scroll-mt-20 flex-col gap-8 px-4 sm:px-6";

export function HowItWorks() {
  return (
    <section aria-labelledby="how-heading" className={SECTION} id="how">
      <Heading
        id="how-heading"
        text="Three steps, and the first entry takes under a minute."
        title="How it works"
      />
      <ol className="grid gap-4 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li
            className="landing-reveal border-border bg-card flex flex-col gap-2 rounded-2xl border p-5"
            key={step.title}
          >
            <span className="text-primary/70 text-4xl font-bold tabular-nums">
              {index + 1}
            </span>
            <h3 className="font-semibold">{step.title}</h3>
            <p className="text-muted-foreground text-sm">{step.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Features() {
  return (
    <section
      aria-labelledby="features-heading"
      className={SECTION}
      id="features"
    >
      <Heading
        id="features-heading"
        text="Everyday spending first, with the bigger money matters close by."
        title="What you can do"
      />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, text }) => (
          <li
            className="landing-reveal group border-border bg-card flex flex-col gap-3 rounded-2xl border p-5 transition-shadow hover:shadow-lg hover:shadow-black/5"
            key={title}
          >
            <span className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex size-11 items-center justify-center rounded-xl transition-colors">
              <Icon aria-hidden="true" className="size-5" />
            </span>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-muted-foreground text-sm">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Offline() {
  return (
    <section aria-labelledby="offline-heading" className={SECTION} id="offline">
      <Heading
        id="offline-heading"
        text="In a basement shop, on a train or on a bad connection."
        title="No network? Keep going."
      />
      <ol className="flex flex-col items-stretch gap-3 md:flex-row md:items-center">
        {OFFLINE_STEPS.map(({ icon: Icon, title, note }, index) => (
          <li
            className="landing-reveal flex flex-1 items-center gap-3"
            key={title}
          >
            <span className="border-border bg-card flex flex-1 items-center gap-3 rounded-2xl border p-4">
              <span className="bg-primary text-primary-foreground flex size-11 shrink-0 items-center justify-center rounded-full">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <span className="flex flex-col">
                <span className="font-semibold">{title}</span>
                <span className="text-muted-foreground text-sm">{note}</span>
              </span>
            </span>
            {index < OFFLINE_STEPS.length - 1 ? (
              <ArrowRightIcon
                aria-hidden="true"
                className="text-muted-foreground hidden size-5 shrink-0 md:block"
              />
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Questions() {
  return (
    <section
      aria-labelledby="questions-heading"
      className={SECTION}
      id="questions"
    >
      <Heading
        id="questions-heading"
        text="The things people usually ask first."
        title="Questions"
      />
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
        {QUESTIONS.map(({ question, answer }) => (
          <details
            className="landing-reveal group border-border bg-card rounded-2xl border px-5"
            key={question}
          >
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-medium">
              {question}
              <ChevronDownIcon
                aria-hidden="true"
                className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
              />
            </summary>
            <p className="text-muted-foreground pb-4 text-sm">{answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function StartNow() {
  return (
    <section aria-labelledby="start-heading" className={SECTION}>
      <div className="landing-reveal bg-primary/10 flex flex-col items-center gap-5 rounded-3xl px-5 py-10 text-center">
        <h2 className="text-3xl font-bold text-balance" id="start-heading">
          Start with today&apos;s first expense
        </h2>
        <p className="text-muted-foreground max-w-md">
          Open it in your browser, or install it for one-tap access.
        </p>
        <LandingActions />
      </div>
    </section>
  );
}
