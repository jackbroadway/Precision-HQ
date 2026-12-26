export function UrgencyBanner() {
  return (
    <div className="fixed inset-x-0 top-0 z-[60] h-9 bg-gold">
      <a
        href="#apply-form"
        className="flex h-full items-center justify-center font-heading text-xs uppercase tracking-wide text-background transition-colors hover:bg-gold-bright sm:text-sm"
      >
        Limited Spots Available — Apply Now
      </a>
    </div>
  );
}
