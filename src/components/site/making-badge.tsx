import { FABRIC_STATUS_LABEL } from "@/content/fabrics";

/**
 * "In making" — cloth that is still being developed or produced. Set per
 * fabric in the admin portal. `overlay` sits on a card's photograph; the
 * default sits inline in the copy.
 */
export default function MakingBadge({
  overlay = false,
  className = "",
}: {
  overlay?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 font-mono text-[0.56rem] uppercase tracking-[0.22em] text-clay-deep ${
        overlay ? "bg-ivory/90 shadow-sm backdrop-blur-sm" : "bg-clay/10 ring-1 ring-clay/25"
      } ${className}`}
    >
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-clay motion-safe:animate-pulse" />
      {FABRIC_STATUS_LABEL["in-making"]}
    </span>
  );
}
