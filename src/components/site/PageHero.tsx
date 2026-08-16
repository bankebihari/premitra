import { Badge } from "@/components/ui/Badge";
import { Container } from "@/components/ui/Container";

/** Compact dark hero used at the top of every inner marketing page. */
export function PageHero({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="bg-aurora relative overflow-hidden">
      <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
      <Container className="relative py-16 sm:py-20">
        <div className="max-w-3xl">
          <Badge tone="light">{eyebrow}</Badge>
          <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white text-balance sm:text-5xl">
            {title}
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-300 text-pretty">
            {description}
          </p>
          {children && <div className="mt-8">{children}</div>}
        </div>
      </Container>
    </section>
  );
}
