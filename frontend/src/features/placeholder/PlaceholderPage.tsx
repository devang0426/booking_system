type PlaceholderPageProps = {
  title: string;
  note: string;
};

/** Holds a route's place until its real page is built (features 10 to 13). */
export function PlaceholderPage({ title, note }: PlaceholderPageProps) {
  return (
    <section className="space-y-2">
      <h1 className="font-display text-4xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
      <p className="text-ink-muted">{note}</p>
    </section>
  );
}
