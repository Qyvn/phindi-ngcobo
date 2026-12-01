export function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <header className="hero-glow text-[#f7f1e6]">
      <div className="mx-auto max-w-6xl px-5 py-16 md:px-8 md:py-24">
        <p className="ornament text-xs font-semibold tracking-[0.25em] uppercase">
          {eyebrow}
        </p>
        <h1 className="mt-5 max-w-3xl text-5xl leading-[1.05] text-[#f7f1e6] text-balance md:text-7xl">
          {title}
        </h1>
        <div className="mt-6 max-w-2xl text-lg leading-8 text-gold-soft">
          {children}
        </div>
      </div>
    </header>
  );
}
