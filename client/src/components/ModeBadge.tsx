import { Badge } from "@/components/ui/badge";

type ModeBadgeProps = {
  mode: "PAPER" | "LIVE";
};

export function ModeBadge({ mode }: ModeBadgeProps) {
  if (mode === "LIVE") {
    return (
      <Badge
        variant="default"
        className="px-3 py-1 text-xs font-bold uppercase bg-primary text-primary-foreground border-primary-border"
        data-testid="badge-mode-live"
      >
        Live
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="px-3 py-1 text-xs font-bold uppercase"
      data-testid="badge-mode-paper"
    >
      Paper
    </Badge>
  );
}
