import type { ReactNode } from "react";

export function SectionHeading({ eyebrow, title, sub, center = false }: { eyebrow?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="h-display mt-3 text-4xl sm:text-5xl">{title}</h2>
      {sub && <p className="mt-4 text-[1.02rem] leading-relaxed text-mist">{sub}</p>}
      <div className={`mt-6 h-px w-16 bg-gold/70 ${center ? "mx-auto" : ""}`} />
    </div>
  );
}

export function PageHero({ eyebrow, title, sub, children }: { eyebrow?: string; title: string; sub?: string; children?: ReactNode }) {
  return (
    <section className="hero-bg grain relative overflow-hidden border-b border-line">
      <div className="container-x relative py-20 sm:py-28">
        {eyebrow && <p className="eyebrow reveal">{eyebrow}</p>}
        <h1 className="h-display reveal reveal-delay-1 mt-4 max-w-3xl text-5xl sm:text-6xl">{title}</h1>
        {sub && <p className="reveal reveal-delay-2 mt-5 max-w-2xl text-lg leading-relaxed text-mist">{sub}</p>}
        {children && <div className="reveal reveal-delay-3 mt-8">{children}</div>}
      </div>
    </section>
  );
}
