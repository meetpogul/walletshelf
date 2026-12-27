import Link from "next/link";

export type LegalSection = { heading: string; points: string[] };

export function LegalPage({
  intro,
  sections,
  title,
}: {
  intro: string;
  sections: LegalSection[];
  title: string;
}) {
  return (
    <main className="bg-background text-foreground mx-auto flex min-h-svh w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <Link
        className="text-primary flex min-h-9 w-fit items-center text-sm font-medium"
        href="/"
      >
        Expense Manager
      </Link>
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted-foreground text-sm">
          Last updated 27 December 2026
        </p>
        <p>{intro}</p>
      </div>
      {sections.map((section) => (
        <section className="flex flex-col gap-2" key={section.heading}>
          <h2 className="text-lg font-semibold">{section.heading}</h2>
          <ul className="text-muted-foreground flex list-disc flex-col gap-1 pl-5">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
