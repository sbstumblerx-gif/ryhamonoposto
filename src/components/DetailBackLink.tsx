import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

type BackRoute = "/" | "/kuljettajat" | "/tiimit" | "/kilpailut" | "/uutiset" | "/sarjat" | "/graphics" | "/tilastot";

export function DetailBackLink({ to, label }: { to: BackRoute; label: string }) {
  return (
    <Link
      to={to}
      className="mb-4 inline-flex items-center gap-2 rounded border border-primary/40 px-3 py-2 text-xs font-display uppercase tracking-widest text-muted-foreground transition hover:border-primary hover:bg-primary/10 hover:text-primary"
    >
      <ArrowLeft size={14} aria-hidden="true" />
      {label}
    </Link>
  );
}
